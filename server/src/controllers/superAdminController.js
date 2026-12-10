import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { Subscription } from '../models/Subscription.js';
import { AIUsageLog } from '../models/AIUsageLog.js';
import { AuditLog } from '../models/AuditLog.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { escapeRegex } from '../utils/sanitize.js';
import {
  isRoleDemotion,
  logAuditEvent,
  revokeUserSessions as revokeSessionsService,
  sanitizeAuditMetadata,
} from '../services/auditService.js';
import { withSuperAdminGuardLock } from '../services/superAdminGuardService.js';

function buildDateRangeFilter(startDate, endDate) {
  if (!startDate && !endDate) return null;
  const range = {};
  if (startDate) {
    range.$gte = new Date(startDate);
  }
  if (endDate) {
    const end = new Date(endDate);
    // Include full end day when date-only string is supplied
    if (/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      end.setUTCHours(23, 59, 59, 999);
    }
    range.$lte = end;
  }
  return range;
}

function toSafeSuperAdminUser(u) {
  return {
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    role: u.role,
    planTier: u.planTier || 'free',
    aiMonthlyQuota: u.aiMonthlyQuota ?? 50,
    authProvider: u.authProvider,
    isActive: u.isActive,
    lastLoginAt: u.lastLoginAt || null,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

function toSafeSubscription(sub) {
  if (!sub) return null;
  const userObj = sub.user && typeof sub.user === 'object' && sub.user._id
    ? {
        id: sub.user._id.toString(),
        name: sub.user.name,
        email: sub.user.email,
        role: sub.user.role,
        planTier: sub.user.planTier || 'free',
        aiMonthlyQuota: sub.user.aiMonthlyQuota ?? 50,
        isActive: sub.user.isActive,
      }
    : sub.user?.toString();

  const grantedByObj = sub.grantedBy && typeof sub.grantedBy === 'object' && sub.grantedBy._id
    ? {
        id: sub.grantedBy._id.toString(),
        name: sub.grantedBy.name,
        email: sub.grantedBy.email,
      }
    : sub.grantedBy?.toString() || null;

  return {
    id: sub._id.toString(),
    user: userObj,
    tier: sub.tier,
    billingStatus: sub.billingStatus,
    provider: sub.provider,
    monthlyAiLimit: sub.monthlyAiLimit,
    currentPeriodStart: sub.currentPeriodStart || null,
    currentPeriodEnd: sub.currentPeriodEnd || null,
    grantedBy: grantedByObj,
    notes: sub.notes || '',
    createdAt: sub.createdAt,
    updatedAt: sub.updatedAt,
  };
}

function toSafeAuditEntry(entry) {
  return {
    id: entry._id.toString(),
    actor: entry.actor?.toString() || null,
    actorEmail: entry.actorEmail || '',
    actorRole: entry.actorRole || 'anonymous',
    action: entry.action,
    targetType: entry.targetType || '',
    targetId: entry.targetId || '',
    summary: entry.summary,
    metadata: sanitizeAuditMetadata(entry.metadata) || {},
    ipAddress: entry.ipAddress || '',
    userAgent: entry.userAgent || '',
    severity: entry.severity || 'info',
    createdAt: entry.createdAt,
  };
}

function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  // Mitigate CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export const getSuperAdminOverview = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    activeUsers,
    inactiveUsers,
    roleGroups,
    tierGroups,
    aiFeatureGroups,
    aiOverallAgg,
    subTierGroups,
    subStatusGroups,
    totalSubscriptionRecords,
    recentAuditDocs,
    totalProducts,
    activeProducts,
    categoriesCount,
    inrProductsCount,
    usdProductsCount,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    User.countDocuments({ isActive: false }),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    User.aggregate([{ $group: { _id: '$planTier', count: { $sum: 1 } } }]),
    AIUsageLog.aggregate([
      {
        $group: {
          _id: { feature: '$feature', status: '$status' },
          count: { $sum: 1 },
          avgLatencyMs: { $avg: '$latencyMs' },
        },
      },
    ]),
    AIUsageLog.aggregate([
      {
        $group: {
          _id: null,
          totalCalls: { $sum: 1 },
          avgLatencyMs: { $avg: '$latencyMs' },
        },
      },
    ]),
    Subscription.aggregate([{ $group: { _id: '$tier', count: { $sum: 1 } } }]),
    Subscription.aggregate([{ $group: { _id: '$billingStatus', count: { $sum: 1 } } }]),
    Subscription.countDocuments(),
    AuditLog.find().sort({ createdAt: -1 }).limit(10).lean(),
    Product.countDocuments(),
    Product.countDocuments({ isActive: true }),
    Category.countDocuments(),
    Product.countDocuments({ currency: 'INR' }),
    Product.countDocuments({ currency: 'USD' }),
  ]);

  const roleCounts = { user: 0, admin: 0, super_admin: 0 };
  for (const r of roleGroups) {
    if (r._id in roleCounts) roleCounts[r._id] = r.count;
  }

  const planTierCounts = { free: 0, pro: 0, enterprise: 0 };
  for (const t of tierGroups) {
    const key = t._id || 'free';
    if (key in planTierCounts) planTierCounts[key] = t.count;
  }

  const aiStatusCounts = {
    success: 0,
    cached: 0,
    fallback: 0,
    timeout: 0,
    quota_exceeded: 0,
    error: 0,
  };
  for (const row of aiFeatureGroups) {
    if (row._id.status in aiStatusCounts) {
      aiStatusCounts[row._id.status] += row.count;
    }
  }

  const subByTier = { free: 0, pro: 0, enterprise: 0 };
  for (const row of subTierGroups) {
    if (row._id in subByTier) subByTier[row._id] = row.count;
  }

  const subByStatus = {
    unconfigured: 0,
    complimentary: 0,
    active: 0,
    past_due: 0,
    canceled: 0,
  };
  for (const row of subStatusGroups) {
    if (row._id in subByStatus) subByStatus[row._id] = row.count;
  }

  res.json({
    success: true,
    data: {
      users: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        roleCounts,
        planTierCounts,
      },
      aiUsage: {
        totalCalls: aiOverallAgg[0]?.totalCalls || 0,
        avgLatencyMs: Math.round(aiOverallAgg[0]?.avgLatencyMs || 0),
        statusCounts: aiStatusCounts,
        breakdown: aiFeatureGroups.map((row) => ({
          feature: row._id.feature,
          status: row._id.status,
          count: row.count,
          avgLatencyMs: Math.round(row.avgLatencyMs || 0),
        })),
      },
      subscriptions: {
        totalRecords: totalSubscriptionRecords,
        byTier: subByTier,
        byBillingStatus: subByStatus,
        paymentProviderConfigured: false,
      },
      catalog: {
        totalProducts,
        activeProducts,
        inactiveProducts: Math.max(0, totalProducts - activeProducts),
        categoriesCount,
        inrProductsCount,
        usdProductsCount,
      },
      recentAuditEvents: recentAuditDocs.map(toSafeAuditEntry),
    },
  });
});

export const listSuperAdminUsers = asyncHandler(async (req, res) => {
  const { page, limit, search, role, status, planTier } = req.query;
  const filter = {};

  if (search) {
    const safe = escapeRegex(search);
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { email: { $regex: safe, $options: 'i' } },
    ];
  }
  if (role) filter.role = role;
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;
  if (planTier) filter.planTier = planTier;

  const skip = (page - 1) * limit;
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const [aiCountsAgg, subs] = userIds.length
    ? await Promise.all([
        AIUsageLog.aggregate([
          { $match: { user: { $in: userIds } } },
          { $group: { _id: '$user', count: { $sum: 1 } } },
        ]),
        Subscription.find({ user: { $in: userIds } }).lean(),
      ])
    : [[], []];

  const aiCountMap = new Map(aiCountsAgg.map((r) => [r._id.toString(), r.count]));
  const subMap = new Map(subs.map((s) => [s.user.toString(), s]));

  res.json({
    success: true,
    data: {
      users: users.map((u) => {
        const sub = subMap.get(u._id.toString());
        return {
          ...toSafeSuperAdminUser(u),
          aiCallCount: aiCountMap.get(u._id.toString()) || 0,
          subscription: sub
            ? {
                tier: sub.tier,
                billingStatus: sub.billingStatus,
                provider: sub.provider,
                monthlyAiLimit: sub.monthlyAiLimit,
              }
            : null,
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

export const updateSuperAdminUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { role, isActive, planTier, aiMonthlyQuota } = req.body;
  const isSelf = id === req.user._id.toString();

  if (isSelf && isActive === false) {
    throw new AppError('Super admins cannot deactivate their own account', 400, 'SELF_DEACTIVATE');
  }
  if (isSelf && role !== undefined && role !== 'super_admin') {
    throw new AppError('Super admins cannot demote their own role', 400, 'SELF_DEMOTE');
  }

  const targetUser = await withSuperAdminGuardLock(async ({ session }) => {
    const userQuery = User.findById(id);
    if (session) userQuery.session(session);
    const foundUser = await userQuery;
    if (!foundUser) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    // Atomically protect against concurrent demotion/deactivation of the last active super_admin
    if (
      foundUser.role === 'super_admin' &&
      ((role !== undefined && role !== 'super_admin') || isActive === false)
    ) {
      const countQuery = User.countDocuments({
        _id: { $ne: foundUser._id },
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

    const prev = {
      role: foundUser.role,
      isActive: foundUser.isActive,
      planTier: foundUser.planTier,
      aiMonthlyQuota: foundUser.aiMonthlyQuota,
    };

    const demoted = isRoleDemotion(prev.role, role);
    const deactivated = prev.isActive !== false && isActive === false;

    if (role !== undefined) foundUser.role = role;
    if (isActive !== undefined) foundUser.isActive = isActive;
    if (planTier !== undefined) foundUser.planTier = planTier;
    if (aiMonthlyQuota !== undefined) foundUser.aiMonthlyQuota = aiMonthlyQuota;
    if (demoted || deactivated) {
      foundUser.tokenVersion = (foundUser.tokenVersion ?? 0) + 1;
    }
    await foundUser.save(session ? { session } : undefined);

    // Keep existing Subscription entitlement record synchronized when plan/quota is modified
    if (planTier !== undefined || aiMonthlyQuota !== undefined) {
      const subQuery = Subscription.findOne({ user: foundUser._id });
      if (session) subQuery.session(session);
      const existingSub = await subQuery;
      if (existingSub) {
        if (planTier !== undefined) existingSub.tier = planTier;
        if (aiMonthlyQuota !== undefined) existingSub.monthlyAiLimit = aiMonthlyQuota;
        await existingSub.save(session ? { session } : undefined);
      }
    }

    if (role !== undefined && role !== prev.role) {
      await logAuditEvent({
        req,
        actor: req.user,
        action: 'USER_ROLE_CHANGED',
        targetType: 'User',
        targetId: foundUser._id.toString(),
        summary: `Super Admin changed role for ${foundUser.email} from ${prev.role} to ${foundUser.role}`,
        metadata: { previousRole: prev.role, newRole: foundUser.role, sessionsRevoked: demoted },
        severity: 'critical',
        session,
      });
    }

    if (isActive !== undefined && isActive !== prev.isActive) {
      await logAuditEvent({
        req,
        actor: req.user,
        action: 'USER_STATUS_CHANGED',
        targetType: 'User',
        targetId: foundUser._id.toString(),
        summary: `Super Admin ${foundUser.isActive ? 'activated' : 'deactivated'} ${foundUser.email}`,
        metadata: { previousActive: prev.isActive, isActive: foundUser.isActive, sessionsRevoked: deactivated },
        severity: foundUser.isActive ? 'info' : 'warning',
        session,
      });
    }

    if (demoted || deactivated) {
      await logAuditEvent({
        req,
        actor: req.user,
        action: 'USER_SESSIONS_REVOKED',
        targetType: 'User',
        targetId: foundUser._id.toString(),
        summary: `Revoked active sessions for ${foundUser.email} after ${demoted ? 'role downgrade' : 'account deactivation'}`,
        metadata: {
          reason: demoted ? 'role_demoted' : 'account_deactivated',
          newTokenVersion: foundUser.tokenVersion,
        },
        severity: 'warning',
        session,
      });
    }

    if (
      (planTier !== undefined && planTier !== prev.planTier) ||
      (aiMonthlyQuota !== undefined && aiMonthlyQuota !== prev.aiMonthlyQuota)
    ) {
      await logAuditEvent({
        req,
        actor: req.user,
        action: 'USER_ENTITLEMENT_UPDATED',
        targetType: 'User',
        targetId: foundUser._id.toString(),
        summary: `Updated plan/quota for ${foundUser.email} (${foundUser.planTier}, ${foundUser.aiMonthlyQuota} AI/mo)`,
        metadata: {
          previousPlanTier: prev.planTier,
          newPlanTier: foundUser.planTier,
          previousQuota: prev.aiMonthlyQuota,
          newQuota: foundUser.aiMonthlyQuota,
        },
        severity: 'info',
        session,
      });
    }

    return foundUser;
  });

  res.json({
    success: true,
    data: { user: toSafeSuperAdminUser(targetUser) },
  });
});

export const revokeSuperAdminUserSessions = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const targetUser = await User.findById(id);
  if (!targetUser) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  await revokeSessionsService({
    targetUser,
    actor: req.user,
    req,
    reason: req.body?.reason || 'super_admin_revocation',
  });

  res.json({
    success: true,
    message: 'All active user sessions have been revoked',
    data: { user: toSafeSuperAdminUser(targetUser) },
  });
});

export const listSuperAdminSubscriptions = asyncHandler(async (req, res) => {
  const { page, limit, tier, billingStatus, search } = req.query;
  const filter = {};
  if (tier) filter.tier = tier;
  if (billingStatus) filter.billingStatus = billingStatus;

  if (search) {
    const safe = escapeRegex(search);
    const matchedUsers = await User.find({
      $or: [{ name: { $regex: safe, $options: 'i' } }, { email: { $regex: safe, $options: 'i' } }],
    })
      .select('_id')
      .limit(200)
      .lean();
    filter.user = { $in: matchedUsers.map((u) => u._id) };
  }

  const skip = (page - 1) * limit;
  const [subs, total, tierGroups, statusGroups, userTierGroups, totalUsers] = await Promise.all([
    Subscription.find(filter)
      .populate('user', 'name email role planTier aiMonthlyQuota isActive')
      .populate('grantedBy', 'name email')
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Subscription.countDocuments(filter),
    Subscription.aggregate([{ $group: { _id: '$tier', count: { $sum: 1 } } }]),
    Subscription.aggregate([{ $group: { _id: '$billingStatus', count: { $sum: 1 } } }]),
    User.aggregate([{ $group: { _id: '$planTier', count: { $sum: 1 } } }]),
    User.countDocuments(),
  ]);

  const byTier = { free: 0, pro: 0, enterprise: 0 };
  for (const row of tierGroups) {
    if (row._id in byTier) byTier[row._id] = row.count;
  }

  const byBillingStatus = {
    unconfigured: 0,
    complimentary: 0,
    active: 0,
    past_due: 0,
    canceled: 0,
  };
  for (const row of statusGroups) {
    if (row._id in byBillingStatus) byBillingStatus[row._id] = row.count;
  }

  const usersByPlanTier = { free: 0, pro: 0, enterprise: 0 };
  for (const row of userTierGroups) {
    const k = row._id || 'free';
    if (k in usersByPlanTier) usersByPlanTier[k] = row.count;
  }

  res.json({
    success: true,
    data: {
      summary: {
        paymentProviderConfigured: false,
        connectedProviders: [],
        totalUsers,
        totalSubscriptionRecords: total,
        byTier,
        byBillingStatus,
        usersByPlanTier,
      },
      subscriptions: subs.map(toSafeSubscription),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

export const updateSuperAdminSubscription = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const {
    tier,
    billingStatus,
    provider,
    monthlyAiLimit,
    currentPeriodStart,
    currentPeriodEnd,
    notes,
  } = req.body;

  // Reject paid payment providers or active paid billing until a payment integration exists
  if (provider && ['stripe', 'razorpay'].includes(provider)) {
    throw new AppError(
      'Payment provider integration (Stripe/Razorpay) is not configured on this server',
      400,
      'PAYMENT_PROVIDER_NOT_CONFIGURED'
    );
  }
  if (billingStatus && ['active', 'past_due'].includes(billingStatus)) {
    throw new AppError(
      'Paid billing statuses require a configured payment gateway; use complimentary, unconfigured, or canceled for manual entitlements',
      400,
      'PAYMENT_PROVIDER_NOT_CONFIGURED'
    );
  }

  const targetUser = await User.findById(userId);
  if (!targetUser) {
    throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  }

  const parsedStart = currentPeriodStart ? new Date(currentPeriodStart) : currentPeriodStart === null ? null : undefined;
  const parsedEnd = currentPeriodEnd ? new Date(currentPeriodEnd) : currentPeriodEnd === null ? null : undefined;
  if (parsedStart && parsedEnd && parsedEnd < parsedStart) {
    throw new AppError('currentPeriodEnd must be on or after currentPeriodStart', 400, 'VALIDATION_ERROR');
  }

  let subscription = await Subscription.findOne({ user: targetUser._id });
  if (!subscription) {
    subscription = new Subscription({
      user: targetUser._id,
      tier: targetUser.planTier || 'free',
      monthlyAiLimit: targetUser.aiMonthlyQuota ?? 50,
    });
  }

  if (tier !== undefined) subscription.tier = tier;
  if (billingStatus !== undefined) subscription.billingStatus = billingStatus;
  if (provider !== undefined) {
    subscription.provider = provider;
  } else if (subscription.billingStatus === 'complimentary' && subscription.provider === 'none') {
    subscription.provider = 'manual_entitlement';
  }
  if (monthlyAiLimit !== undefined) subscription.monthlyAiLimit = monthlyAiLimit;
  if (parsedStart !== undefined) subscription.currentPeriodStart = parsedStart || undefined;
  if (parsedEnd !== undefined) subscription.currentPeriodEnd = parsedEnd || undefined;
  if (notes !== undefined) subscription.notes = notes;
  subscription.grantedBy = req.user._id;

  await subscription.save();

  // Keep User record synchronized with Subscription entitlement
  targetUser.planTier = subscription.tier;
  targetUser.aiMonthlyQuota = subscription.monthlyAiLimit;
  await targetUser.save();

  const populated = await Subscription.findById(subscription._id)
    .populate('user', 'name email role planTier aiMonthlyQuota isActive')
    .populate('grantedBy', 'name email')
    .lean();

  await logAuditEvent({
    req,
    actor: req.user,
    action: 'SUBSCRIPTION_ENTITLEMENT_UPDATED',
    targetType: 'Subscription',
    targetId: subscription._id.toString(),
    summary: `Updated entitlement for ${targetUser.email}: tier=${subscription.tier}, status=${subscription.billingStatus}, limit=${subscription.monthlyAiLimit}`,
    metadata: {
      targetUserId: targetUser._id.toString(),
      tier: subscription.tier,
      billingStatus: subscription.billingStatus,
      provider: subscription.provider,
      monthlyAiLimit: subscription.monthlyAiLimit,
    },
    severity: 'warning',
  });

  res.json({
    success: true,
    data: {
      subscription: toSafeSubscription(populated),
      user: toSafeSuperAdminUser(targetUser),
    },
  });
});

export const getSuperAdminAiUsage = asyncHandler(async (req, res) => {
  const { page, limit, userId, feature, status, startDate, endDate } = req.query;
  const filter = {};

  if (userId) filter.user = new mongoose.Types.ObjectId(userId);
  if (feature) filter.feature = feature;
  if (status) filter.status = status;

  const dateFilter = buildDateRangeFilter(startDate, endDate);
  if (dateFilter) filter.createdAt = dateFilter;

  const skip = (page - 1) * limit;
  const [logs, total, summaryAgg, featureAgg, modelAgg] = await Promise.all([
    AIUsageLog.find(filter)
      .populate('user', 'name email planTier')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    AIUsageLog.countDocuments(filter),
    AIUsageLog.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalCalls: { $sum: 1 },
          successCount: { $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] } },
          cachedCount: { $sum: { $cond: [{ $eq: ['$status', 'cached'] }, 1, 0] } },
          fallbackCount: { $sum: { $cond: [{ $eq: ['$status', 'fallback'] }, 1, 0] } },
          timeoutCount: { $sum: { $cond: [{ $eq: ['$status', 'timeout'] }, 1, 0] } },
          quotaExceededCount: { $sum: { $cond: [{ $eq: ['$status', 'quota_exceeded'] }, 1, 0] } },
          errorCount: { $sum: { $cond: [{ $eq: ['$status', 'error'] }, 1, 0] } },
          avgLatencyMs: { $avg: '$latencyMs' },
          minLatencyMs: { $min: '$latencyMs' },
          maxLatencyMs: { $max: '$latencyMs' },
        },
      },
    ]),
    AIUsageLog.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$feature',
          total: { $sum: 1 },
          success: { $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] } },
          cached: { $sum: { $cond: [{ $eq: ['$status', 'cached'] }, 1, 0] } },
          fallback: { $sum: { $cond: [{ $eq: ['$status', 'fallback'] }, 1, 0] } },
          failed: {
            $sum: {
              $cond: [{ $in: ['$status', ['timeout', 'quota_exceeded', 'error']] }, 1, 0],
            },
          },
          avgLatencyMs: { $avg: '$latencyMs' },
        },
      },
      { $sort: { total: -1 } },
    ]),
    AIUsageLog.aggregate([
      { $match: filter },
      { $group: { _id: '$model', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  const s = summaryAgg[0] || {};
  res.json({
    success: true,
    data: {
      summary: {
        totalCalls: s.totalCalls || 0,
        successCount: s.successCount || 0,
        cachedCount: s.cachedCount || 0,
        fallbackCount: s.fallbackCount || 0,
        timeoutCount: s.timeoutCount || 0,
        quotaExceededCount: s.quotaExceededCount || 0,
        errorCount: s.errorCount || 0,
        avgLatencyMs: Math.round(s.avgLatencyMs || 0),
        minLatencyMs: s.minLatencyMs ?? 0,
        maxLatencyMs: s.maxLatencyMs ?? 0,
        configuredModel: env.geminiModel,
        geminiConfigured: Boolean(env.geminiApiKey),
        tokenTrackingSupported: false,
      },
      byFeature: featureAgg.map((f) => ({
        feature: f._id,
        total: f.total,
        success: f.success,
        cached: f.cached,
        fallback: f.fallback,
        failed: f.failed,
        avgLatencyMs: Math.round(f.avgLatencyMs || 0),
      })),
      modelsUsed: modelAgg.map((m) => ({ model: m._id || 'unknown', count: m.count })),
      logs: logs.map((l) => ({
        id: l._id.toString(),
        user: l.user
          ? {
              id: l.user._id?.toString(),
              name: l.user.name,
              email: l.user.email,
              planTier: l.user.planTier || 'free',
            }
          : null,
        feature: l.feature,
        model: l.model,
        status: l.status,
        latencyMs: l.latencyMs,
        errorMessage: l.errorMessage || '',
        createdAt: l.createdAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

function buildAuditLogFilter({ actor, action, severity, targetType, startDate, endDate }) {
  const filter = {};
  if (actor) {
    if (/^[0-9a-fA-F]{24}$/.test(actor)) {
      filter.actor = new mongoose.Types.ObjectId(actor);
    } else {
      filter.actorEmail = { $regex: escapeRegex(actor), $options: 'i' };
    }
  }
  if (action) {
    filter.action = { $regex: escapeRegex(action), $options: 'i' };
  }
  if (severity) filter.severity = severity;
  if (targetType) {
    filter.targetType = { $regex: escapeRegex(targetType), $options: 'i' };
  }
  const dateFilter = buildDateRangeFilter(startDate, endDate);
  if (dateFilter) filter.createdAt = dateFilter;
  return filter;
}

export const listSuperAdminAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, ...filterParams } = req.query;
  const filter = buildAuditLogFilter(filterParams);
  const skip = (page - 1) * limit;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      logs: logs.map(toSafeAuditEntry),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
  });
});

export const exportSuperAdminAuditLogs = asyncHandler(async (req, res) => {
  const { page: _p, limit: _l, ...filterParams } = req.query;
  const filter = buildAuditLogFilter(filterParams);

  const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(2000).lean();

  await logAuditEvent({
    req,
    actor: req.user,
    action: 'AUDIT_LOGS_EXPORTED',
    targetType: 'AuditLog',
    summary: `Exported ${logs.length} audit log record(s) to CSV`,
    metadata: { rowCount: logs.length, filters: filterParams },
    severity: 'info',
  });

  const headers = [
    'id',
    'createdAt',
    'severity',
    'action',
    'actorEmail',
    'actorRole',
    'targetType',
    'targetId',
    'summary',
    'ipAddress',
    'metadata',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of logs) {
    const safe = toSafeAuditEntry(row);
    const cells = [
      safe.id,
      safe.createdAt ? new Date(safe.createdAt).toISOString() : '',
      safe.severity,
      safe.action,
      safe.actorEmail,
      safe.actorRole,
      safe.targetType,
      safe.targetId,
      safe.summary,
      safe.ipAddress,
      JSON.stringify(safe.metadata || {}),
    ];
    lines.push(cells.map(escapeCsvCell).join(','));
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="trustcart-audit-logs.csv"');
  res.status(200).send(lines.join('\r\n'));
});

export const getSuperAdminSecuritySummary = asyncHandler(async (_req, res) => {
  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [
    totalUsers,
    activeUsers,
    inactiveUsers,
    roleGroups,
    failedLogins24h,
    revocations24h,
    critical24h,
    warning24h,
    recentFailedLogins,
    recentSessionRevocations,
    recentCriticalEvents,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    User.countDocuments({ isActive: false }),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    AuditLog.countDocuments({ action: 'AUTH_LOGIN_FAILED', createdAt: { $gte: since24h } }),
    AuditLog.countDocuments({ action: 'USER_SESSIONS_REVOKED', createdAt: { $gte: since24h } }),
    AuditLog.countDocuments({ severity: 'critical', createdAt: { $gte: since24h } }),
    AuditLog.countDocuments({ severity: 'warning', createdAt: { $gte: since24h } }),
    AuditLog.find({ action: 'AUTH_LOGIN_FAILED' }).sort({ createdAt: -1 }).limit(10).lean(),
    AuditLog.find({ action: 'USER_SESSIONS_REVOKED' }).sort({ createdAt: -1 }).limit(10).lean(),
    AuditLog.find({ severity: { $in: ['critical', 'warning'] } })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const roleCounts = { user: 0, admin: 0, super_admin: 0 };
  for (const r of roleGroups) {
    if (r._id in roleCounts) roleCounts[r._id] = r.count;
  }

  res.json({
    success: true,
    data: {
      accounts: {
        totalUsers,
        activeUsers,
        inactiveUsers,
        roleCounts,
      },
      eventsLast24h: {
        failedLogins: failedLogins24h,
        sessionRevocations: revocations24h,
        criticalEvents: critical24h,
        warningEvents: warning24h,
      },
      recentFailedLogins: recentFailedLogins.map(toSafeAuditEntry),
      recentSessionRevocations: recentSessionRevocations.map(toSafeAuditEntry),
      recentCriticalEvents: recentCriticalEvents.map(toSafeAuditEntry),
      securityPosture: {
        jwtConfigured: Boolean(env.jwtSecret),
        geminiConfigured: Boolean(env.geminiApiKey),
        googleOAuthEnabled: env.google.enabled,
        emailNotificationsEnabled: env.smtp.enabled,
        auditLogMode: 'append_only',
      },
    },
  });
});

function buildSuperAdminProductFilter({ search, category, availability, dataSource }) {
  const filter = {};
  if (search) {
    const safe = escapeRegex(search);
    filter.$or = [
      { name: { $regex: safe, $options: 'i' } },
      { brand: { $regex: safe, $options: 'i' } },
      { categoryName: { $regex: safe, $options: 'i' } },
      { slug: { $regex: safe, $options: 'i' } },
    ];
  }
  if (category) {
    if (/^[0-9a-fA-F]{24}$/.test(category)) {
      filter.category = new mongoose.Types.ObjectId(category);
    } else {
      filter.categoryName = { $regex: `^${escapeRegex(category)}$`, $options: 'i' };
    }
  }
  if (availability) {
    filter.availabilityStatus = { $regex: `^${escapeRegex(availability)}$`, $options: 'i' };
  }
  if (dataSource) {
    filter.dataSource = dataSource;
  }
  return filter;
}

function slugifyCatalogImport(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const listSuperAdminProducts = asyncHandler(async (req, res) => {
  const { page, limit, sort, ...filterParams } = req.query;
  const filter = buildSuperAdminProductFilter(filterParams);

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { currentPrice: 1 },
    price_desc: { currentPrice: -1 },
    rating_desc: { averageRating: -1, reviewCount: -1 },
    name_asc: { name: 1 },
  };

  const skip = (page - 1) * limit;
  const [products, total, categories, totalProducts, activeProducts, inrProductsCount] =
    await Promise.all([
      Product.find(filter).sort(sortMap[sort] || sortMap.newest).skip(skip).limit(limit).lean(),
      Product.countDocuments(filter),
      Category.find().sort({ name: 1 }).lean(),
      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ currency: 'INR' }),
    ]);

  res.json({
    success: true,
    data: {
      summary: {
        totalProducts,
        activeProducts,
        inrProductsCount,
        categoriesCount: categories.length,
      },
      categories,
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

export const importSuperAdminProducts = asyncHandler(async (req, res) => {
  const { items, dataSource } = req.body;
  const categories = await Category.find().lean();
  const byId = new Map(categories.map((c) => [c._id.toString(), c]));
  const bySlug = new Map(categories.map((c) => [c.slug.toLowerCase(), c]));
  const byName = new Map(categories.map((c) => [c.name.toLowerCase(), c]));

  const existingDocs = await Product.find().select('slug name').lean();
  const existingSlugs = new Set(existingDocs.map((p) => p.slug.toLowerCase()));
  const existingNames = new Set(existingDocs.map((p) => p.name.toLowerCase()));

  const docsToInsert = [];
  const skipped = [];
  const errors = [];

  for (let idx = 0; idx < items.length; idx += 1) {
    const row = items[idx];
    const resolvedCategory =
      (row.categoryId && byId.get(row.categoryId)) ||
      (row.categorySlug && bySlug.get(row.categorySlug.toLowerCase())) ||
      (row.categoryName && byName.get(row.categoryName.toLowerCase())) ||
      null;

    if (!resolvedCategory) {
      errors.push({ index: idx, name: row.name, reason: 'Category not found' });
      continue;
    }

    const baseSlug = slugifyCatalogImport(row.name);
    if (!baseSlug) {
      errors.push({ index: idx, name: row.name, reason: 'Invalid product slug' });
      continue;
    }

    if (existingSlugs.has(baseSlug) || existingNames.has(row.name.toLowerCase())) {
      skipped.push({ index: idx, name: row.name, reason: 'Duplicate product name or slug' });
      continue;
    }

    existingSlugs.add(baseSlug);
    existingNames.add(row.name.toLowerCase());

    const inStock = !/out of stock/i.test(row.availabilityStatus || 'In Stock');
    docsToInsert.push({
      name: row.name,
      slug: baseSlug,
      brand: row.brand,
      category: resolvedCategory._id,
      categoryName: resolvedCategory.name,
      description: row.description,
      currentPrice: row.currentPrice,
      ...(row.originalPrice !== undefined ? { originalPrice: row.originalPrice } : {}),
      currency: row.currency || 'INR',
      lowestRecordedPrice: row.currentPrice,
      highestRecordedPrice: Math.max(row.currentPrice, row.originalPrice ?? row.currentPrice),
      availabilityStatus: row.availabilityStatus || 'In Stock',
      images: row.images || [],
      tags: row.tags || [],
      specifications: row.specifications || {},
      averageRating: 0,
      reviewCount: 0,
      dataSource,
      sellers: [
        {
          sellerName: dataSource === 'sample' ? 'TrustCart Sample Catalog' : 'TrustCart Curated Catalog',
          price: row.currentPrice,
          shipping: row.currentPrice >= 499 ? 'Free standard shipping' : '₹49 shipping',
          inStock,
          sellerRating: 4.5,
          dataSource: dataSource === 'sample' ? 'sample' : 'verified_partner',
        },
      ],
      priceHistory: [
        {
          price: row.currentPrice,
          date: new Date(),
          seller: 'Initial Import',
          dataSource: dataSource === 'sample' ? 'sample' : 'verified_partner',
        },
      ],
      createdBy: req.user._id,
    });
  }

  let insertedProducts = [];
  if (docsToInsert.length > 0) {
    insertedProducts = await Product.insertMany(docsToInsert, { ordered: true });
  }

  await logAuditEvent({
    req,
    actor: req.user,
    action: 'PRODUCT_BULK_IMPORTED',
    targetType: 'Product',
    summary: `Bulk imported ${insertedProducts.length} product(s) (${skipped.length} duplicate(s) skipped, ${errors.length} error(s))`,
    metadata: {
      importedCount: insertedProducts.length,
      skippedCount: skipped.length,
      errorCount: errors.length,
      dataSource,
    },
    severity: 'warning',
  });

  res.status(insertedProducts.length > 0 ? 201 : 200).json({
    success: true,
    data: {
      importedCount: insertedProducts.length,
      skippedCount: skipped.length,
      errorCount: errors.length,
      skipped: skipped.slice(0, 20),
      errors: errors.slice(0, 20),
      products: insertedProducts,
    },
  });
});

export const exportSuperAdminProducts = asyncHandler(async (req, res) => {
  const { format, ...filterParams } = req.query;
  const filter = buildSuperAdminProductFilter(filterParams);
  const products = await Product.find(filter).sort({ createdAt: -1 }).limit(5000).lean();

  await logAuditEvent({
    req,
    actor: req.user,
    action: 'PRODUCT_CATALOG_EXPORTED',
    targetType: 'Product',
    summary: `Exported ${products.length} catalog product(s) as ${format.toUpperCase()}`,
    metadata: { count: products.length, format, filters: filterParams },
    severity: 'info',
  });

  if (format === 'json') {
    const cleanJson = products.map((p) => ({
      id: p._id.toString(),
      name: p.name,
      slug: p.slug,
      brand: p.brand,
      categoryName: p.categoryName,
      currentPrice: p.currentPrice,
      originalPrice: p.originalPrice ?? null,
      currency: p.currency || 'INR',
      availabilityStatus: p.availabilityStatus || 'In Stock',
      averageRating: p.averageRating ?? 0,
      reviewCount: p.reviewCount ?? 0,
      dataSource: p.dataSource,
      originalCurrency: p.originalCurrency || null,
      originalCurrentPrice: p.originalCurrentPrice ?? null,
      isActive: p.isActive,
      createdAt: p.createdAt,
    }));
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="trustcart-products.json"');
    return res.status(200).send(JSON.stringify(cleanJson, null, 2));
  }

  const headers = [
    'id',
    'name',
    'slug',
    'brand',
    'categoryName',
    'currentPrice',
    'currency',
    'availabilityStatus',
    'averageRating',
    'reviewCount',
    'dataSource',
    'originalCurrency',
    'originalCurrentPrice',
    'isActive',
    'createdAt',
  ];
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const p of products) {
    const cells = [
      p._id.toString(),
      p.name,
      p.slug,
      p.brand,
      p.categoryName,
      p.currentPrice,
      p.currency || 'INR',
      p.availabilityStatus || 'In Stock',
      p.averageRating ?? 0,
      p.reviewCount ?? 0,
      p.dataSource || 'sample',
      p.originalCurrency || '',
      p.originalCurrentPrice ?? '',
      Boolean(p.isActive),
      p.createdAt ? new Date(p.createdAt).toISOString() : '',
    ];
    lines.push(cells.map(escapeCsvCell).join(','));
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="trustcart-products.csv"');
  return res.status(200).send(lines.join('\r\n'));
});
