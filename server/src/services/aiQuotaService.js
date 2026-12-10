import { env } from '../config/env.js';
import { AIUsageLog } from '../models/AIUsageLog.js';
import { AiQuotaUsage } from '../models/AiQuotaUsage.js';
import { Subscription } from '../models/Subscription.js';
import { AppError } from '../utils/errors.js';

/**
 * Statuses in AIUsageLog that count against a user's monthly AI quota:
 * - 'success': live Gemini generation completed
 * - 'fallback': deterministic heuristic generation ran (counts when executing uncached AI analysis)
 *
 * Excluded from quota consumption:
 * - 'cached': cache hit serving an existing ReviewAnalysis without running AI
 * - 'timeout' / 'error' / 'quota_exceeded': failed or rejected calls release reserved slots
 */
export const BILLABLE_AI_STATUSES = ['success', 'fallback'];

export function getUtcMonthBounds(now = new Date()) {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const periodStart = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  const periodKey = `${year}-${String(month + 1).padStart(2, '0')}`;
  return { periodKey, periodStart };
}

/**
 * Resolves a user's effective monthly AI quota using User.aiMonthlyQuota and Subscription.
 * Active/complimentary/unconfigured subscriptions honor Subscription.monthlyAiLimit when valid;
 * canceled or expired entitlements cannot grant elevated limits above the free baseline (50).
 */
export async function resolveEffectiveMonthlyQuota(user) {
  const userQuota = typeof user?.aiMonthlyQuota === 'number' ? Math.max(0, user.aiMonthlyQuota) : 50;
  const subscription = await Subscription.findOne({ user: user._id }).lean();

  if (!subscription) {
    return userQuota;
  }

  const subLimit =
    typeof subscription.monthlyAiLimit === 'number' ? Math.max(0, subscription.monthlyAiLimit) : userQuota;
  const isExpired =
    Boolean(subscription.currentPeriodEnd) && new Date(subscription.currentPeriodEnd) < new Date();
  const isCanceled = subscription.billingStatus === 'canceled';

  if (isExpired || isCanceled) {
    return Math.min(userQuota, subLimit, 50);
  }

  return subLimit;
}

async function ensureMonthlyLedgerSynced({ userId, periodKey, actualCount }) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await AiQuotaUsage.updateOne(
        { user: userId, periodKey },
        { $max: { consumed: actualCount } },
        { upsert: true }
      );
      return;
    } catch (err) {
      if (err?.code !== 11000 || attempt === 1) {
        throw err;
      }
    }
  }
}

/**
 * Atomically reserves 1 monthly AI quota slot BEFORE running AI execution so concurrent
 * requests cannot exceed the user's monthly quota via check-then-act races.
 */
export async function reserveMonthlyAiQuota({ user, feature }) {
  if (!user) {
    return {
      enforced: false,
      release: async () => {},
    };
  }

  const limit = await resolveEffectiveMonthlyQuota(user);
  const { periodKey, periodStart } = getUtcMonthBounds();

  const actualBillableCount = await AIUsageLog.countDocuments({
    user: user._id,
    createdAt: { $gte: periodStart },
    status: { $in: BILLABLE_AI_STATUSES },
  });

  await ensureMonthlyLedgerSynced({
    userId: user._id,
    periodKey,
    actualCount: actualBillableCount,
  });

  const reservedDoc = await AiQuotaUsage.findOneAndUpdate(
    {
      user: user._id,
      periodKey,
      consumed: { $lt: limit },
    },
    {
      $inc: { consumed: 1 },
    },
    { new: true }
  );

  if (!reservedDoc) {
    await AIUsageLog.create({
      user: user._id,
      feature,
      model: env.geminiModel,
      status: 'quota_exceeded',
      latencyMs: 0,
      errorMessage: `Monthly AI quota limit (${limit}) reached`,
    }).catch(() => {});

    throw new AppError(
      `Monthly AI quota of ${limit} request(s) reached for this billing period.`,
      429,
      'AI_MONTHLY_QUOTA_EXCEEDED'
    );
  }

  let released = false;
  return {
    enforced: true,
    limit,
    used: reservedDoc.consumed,
    remaining: Math.max(0, limit - reservedDoc.consumed),
    async release() {
      if (released) return;
      released = true;
      await AiQuotaUsage.updateOne(
        { user: user._id, periodKey, consumed: { $gt: 0 } },
        { $inc: { consumed: -1 } }
      ).catch(() => {});
    },
  };
}
