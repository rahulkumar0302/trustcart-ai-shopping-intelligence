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

export const updateUserAdminSchema = z.object({
  role: z.enum(['user', 'admin']).optional(),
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
  if (req.params.id === req.user._id.toString() && req.body.isActive === false) {
    throw new AppError('Administrators cannot deactivate their own account', 400, 'SELF_DEACTIVATE');
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true }
  );

  if (!user) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  res.json({
    success: true,
    data: { user: user.toSafeJSON() },
  });
});

export const listAdminProducts = asyncHandler(async (_req, res) => {
  const products = await Product.find().sort({ createdAt: -1 }).limit(200).lean();
  res.json({
    success: true,
    data: { products },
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

  res.json({
    success: true,
    data: { review },
  });
});
