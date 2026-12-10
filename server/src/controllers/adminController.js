import { z } from 'zod';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Review } from '../models/Review.js';
import { AIUsageLog } from '../models/AIUsageLog.js';
import { ReviewAnalysis } from '../models/ReviewAnalysis.js';
import { Comparison } from '../models/Comparison.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { escapeRegex } from '../utils/sanitize.js';
import { recomputeProductRating } from './productController.js';
import { isRoleDemotion, logAuditEvent } from '../services/auditService.js';
import { withSuperAdminGuardLock } from '../services/superAdminGuardService.js';

export const updateUserAdminSchema = z.object({
  role: z.enum(['user', 'admin', 'super_admin']).optional(),
  isActive: z.boolean().optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(300).optional(),
  icon: z.string().trim().max(40).optional(),
  isActive: z.boolean().optional(),
});

export const moderateReviewSchema = z.object({
  moderationStatus: z.enum(['approved', 'flagged', 'hidden']),
});

export const getAdminAnalytics = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    activeUsers,
    totalProducts,
    totalCategories,
    totalReviews,
    flaggedReviewsCount,
    totalAnalyses,
    totalComparisons,
    aiStatsAgg,
    categoryCountsAgg,
    recentAiLogs,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    Product.countDocuments(),
    Category.countDocuments(),
    Review.countDocuments(),
    Review.countDocuments({ $or: [{ moderationStatus: 'flagged' }, { suspiciousScore: { $gte: 60 } }] }),
    ReviewAnalysis.countDocuments(),
    Comparison.countDocuments(),
    AIUsageLog.aggregate([
      {
        $group: {
          _id: { feature: '$feature', status: '$status' },
          count: { $sum: 1 },
          avgLatencyMs: { $avg: '$latencyMs' },
        },
      },
    ]),
    Product.aggregate([
      { $group: { _id: '$categoryName', count: { $sum: 1 }, avgPrice: { $avg: '$currentPrice' } } },
      { $sort: { count: -1 } },
    ]),
    AIUsageLog.find().populate('user', 'name email').sort({ createdAt: -1 }).limit(20).lean(),
  ]);

  res.json({
    success: true,
    data: {
      overview: {
        totalUsers,
        activeUsers,
        totalProducts,
        totalCategories,
        totalReviews,
        flaggedReviewsCount,
        totalAnalyses,
        totalComparisons,
      },
      aiUsageBreakdown: aiStatsAgg.map((row) => ({
        feature: row._id.feature,
        status: row._id.status,
        count: row.count,
        avgLatencyMs: Math.round(row.avgLatencyMs || 0),
      })),
      categoryDistribution: categoryCountsAgg.map((c) => ({
        category: c._id,
        count: c.count,
        avgPrice: Math.round(c.avgPrice || 0),
      })),
      recentAiLogs,
    },
  });
});

export const listAdminUsers = asyncHandler(async (req, res) => {
  const search = req.query.search?.trim();
  const safeSearch = search ? escapeRegex(search) : '';
  const filter = safeSearch
    ? { $or: [{ name: { $regex: safeSearch, $options: 'i' } }, { email: { $regex: safeSearch, $options: 'i' } }] }
    : {};

  const users = await User.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  res.json({
    success: true,
    data: {
      users: users.map((u) => ({
        id: u._id.toString(),
        name: u.name,
        email: u.email,
        role: u.role,
        authProvider: u.authProvider,
        isActive: u.isActive,
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
      })),
    },
  });
});

export const updateAdminUser = asyncHandler(async (req, res) => {
  const isSelf = req.params.id === req.user._id.toString();
  if (isSelf && req.body.isActive === false) {
    throw new AppError('Administrators cannot deactivate their own account', 400, 'SELF_DEACTIVATE');
  }

  const isCallerSuperAdmin = req.user.role === 'super_admin';
  const result = await withSuperAdminGuardLock(async ({ session }) => {
    const targetQuery = User.findById(req.params.id);
    if (session) targetQuery.session(session);
    const targetUser = await targetQuery;

    if (!targetUser) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    if (!isCallerSuperAdmin) {
      if (req.body.role === 'super_admin' || targetUser.role === 'super_admin') {
        throw new AppError(
          'Only a super_admin can assign or modify super_admin accounts',
          403,
          'FORBIDDEN'
        );
      }
    }

    // Atomically protect the last active super_admin account under exclusive guard lock
    if (
      targetUser.role === 'super_admin' &&
      ((req.body.role && req.body.role !== 'super_admin') || req.body.isActive === false)
    ) {
      const countQuery = User.countDocuments({
        _id: { $ne: targetUser._id },
        role: 'super_admin',
        isActive: true,
      });
      if (session) countQuery.session(session);
      const otherActiveSuperAdmins = await countQuery;
      if (otherActiveSuperAdmins === 0) {
        throw new AppError(
          'Cannot demote or deactivate the last active super_admin account',
          400,
          'LAST_SUPER_ADMIN'
        );
      }
    }

    if (isSelf && isRoleDemotion(targetUser.role, req.body.role)) {
      throw new AppError('Administrators cannot demote their own role', 400, 'SELF_DEMOTE');
    }

    const previousRole = targetUser.role;
    const previousActive = targetUser.isActive;
    const demoted = isRoleDemotion(previousRole, req.body.role);
    const deactivated = previousActive !== false && req.body.isActive === false;

    if (req.body.role !== undefined) targetUser.role = req.body.role;
    if (req.body.isActive !== undefined) targetUser.isActive = req.body.isActive;
    if (demoted || deactivated) {
      targetUser.tokenVersion = (targetUser.tokenVersion ?? 0) + 1;
    }

    await targetUser.save(session ? { session } : undefined);

    if (req.body.role !== undefined && req.body.role !== previousRole) {
      await logAuditEvent({
        req,
        actor: req.user,
        action: 'USER_ROLE_CHANGED',
        targetType: 'User',
        targetId: targetUser._id.toString(),
        summary: `Changed role for ${targetUser.email} from ${previousRole} to ${targetUser.role}`,
        metadata: { previousRole, newRole: targetUser.role, sessionsRevoked: demoted },
        severity: targetUser.role === 'super_admin' || demoted ? 'critical' : 'warning',
        session,
      });
    }

    if (req.body.isActive !== undefined && req.body.isActive !== previousActive) {
      await logAuditEvent({
        req,
        actor: req.user,
        action: 'USER_STATUS_CHANGED',
        targetType: 'User',
        targetId: targetUser._id.toString(),
        summary: `${targetUser.isActive ? 'Activated' : 'Deactivated'} user account ${targetUser.email}`,
        metadata: { previousActive, isActive: targetUser.isActive, sessionsRevoked: deactivated },
        severity: targetUser.isActive ? 'info' : 'warning',
        session,
      });
    }

    if (demoted || deactivated) {
      await logAuditEvent({
        req,
        actor: req.user,
        action: 'USER_SESSIONS_REVOKED',
        targetType: 'User',
        targetId: targetUser._id.toString(),
        summary: `Revoked active sessions for ${targetUser.email} after ${demoted ? 'role downgrade' : 'account deactivation'}`,
        metadata: {
          reason: demoted ? 'role_demoted' : 'account_deactivated',
          newTokenVersion: targetUser.tokenVersion,
        },
        severity: 'warning',
        session,
      });
    }

    return targetUser;
  });

  res.json({
    success: true,
    data: { user: result.toSafeJSON() },
  });
});

export const listAdminProducts = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(500, Math.max(1, Number(req.query.limit) || 100));
  const search = req.query.search?.trim();
  const category = req.query.category?.trim();

  const filter = {};
  if (search) {
    const safe = escapeRegex(search);
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { brand: { $regex: safe, $options: 'i' } },
      { categoryName: { $regex: safe, $options: 'i' } },
    ];
  }
  if (category) {
    if (/^[0-9a-fA-F]{24}$/.test(category)) {
      filter.category = category;
    } else {
      filter.categoryName = { $regex: `^${escapeRegex(category)}$`, $options: 'i' };
    }
  }

  const skip = (page - 1) * limit;
  const [products, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

export const listCategoriesAdmin = asyncHandler(async (_req, res) => {
  const categories = await Category.find().sort({ name: 1 }).lean();
  res.json({
    success: true,
    data: { categories },
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const slug = req.body.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const category = await Category.create({
    ...req.body,
    slug,
  });

  await logAuditEvent({
    req,
    actor: req.user,
    action: 'CATEGORY_CREATED',
    targetType: 'Category',
    targetId: category._id.toString(),
    summary: `Created category "${category.name}"`,
    metadata: { name: category.name, slug: category.slug },
  });

  res.status(201).json({
    success: true,
    data: { category },
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true }
  );
  if (!category) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }

  await logAuditEvent({
    req,
    actor: req.user,
    action: 'CATEGORY_UPDATED',
    targetType: 'Category',
    targetId: category._id.toString(),
    summary: `Updated category "${category.name}"`,
    metadata: { updatedFields: Object.keys(req.body || {}) },
  });

  res.json({
    success: true,
    data: { category },
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const inUse = await Product.exists({ category: req.params.id });
  if (inUse) {
    throw new AppError(
      'Cannot delete a category that still has products assigned',
      400,
      'CATEGORY_IN_USE'
    );
  }
  const deleted = await Category.findByIdAndDelete(req.params.id);
  if (!deleted) {
    throw new AppError('Category not found', 404, 'CATEGORY_NOT_FOUND');
  }

  await logAuditEvent({
    req,
    actor: req.user,
    action: 'CATEGORY_DELETED',
    targetType: 'Category',
    targetId: deleted._id.toString(),
    summary: `Deleted category "${deleted.name}"`,
    metadata: { name: deleted.name, slug: deleted.slug },
    severity: 'warning',
  });

  res.json({
    success: true,
    message: 'Category deleted',
  });
});

export const listModerationReviews = asyncHandler(async (req, res) => {
  const status = req.query.status;
  const filter = {};
  if (status === 'suspicious') {
    filter.$or = [{ moderationStatus: 'flagged' }, { suspiciousScore: { $gte: 60 } }];
  } else if (status) {
    filter.moderationStatus = status;
  }

  const reviews = await Review.find(filter)
    .populate('product', 'name brand')
    .sort({ suspiciousScore: -1, createdAt: -1 })
    .limit(100)
    .lean();

  res.json({
    success: true,
    data: { reviews },
  });
});

export const moderateReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { $set: { moderationStatus: req.body.moderationStatus } },
    { new: true }
  );

  if (!review) {
    throw new AppError('Review not found', 404, 'REVIEW_NOT_FOUND');
  }

  await recomputeProductRating(review.product);

  await logAuditEvent({
    req,
    actor: req.user,
    action: 'REVIEW_MODERATED',
    targetType: 'Review',
    targetId: review._id.toString(),
    summary: `Review ${review._id.toString()} set to "${review.moderationStatus}"`,
    metadata: {
      productId: review.product?.toString(),
      moderationStatus: review.moderationStatus,
    },
    severity: review.moderationStatus === 'hidden' ? 'warning' : 'info',
  });

  res.json({
    success: true,
    data: { review },
  });
});
