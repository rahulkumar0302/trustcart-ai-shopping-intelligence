import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid MongoDB ObjectId');

const optionalDateString = z
  .string()
  .trim()
  .optional()
  .refine((val) => !val || !Number.isNaN(Date.parse(val)), {
    message: 'Invalid date format',
  });

export const userIdParamSchema = z.object({
  id: objectIdSchema,
});

export const subscriptionUserParamSchema = z.object({
  userId: objectIdSchema,
});

export const listSuperAdminUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  role: z.enum(['user', 'admin', 'super_admin']).optional(),
  status: z.enum(['active', 'inactive']).optional(),
  planTier: z.enum(['free', 'pro', 'enterprise']).optional(),
});

export const updateSuperAdminUserSchema = z
  .object({
    role: z.enum(['user', 'admin', 'super_admin']).optional(),
    isActive: z.boolean().optional(),
    planTier: z.enum(['free', 'pro', 'enterprise']).optional(),
    aiMonthlyQuota: z.coerce.number().int().min(0).max(100000).optional(),
  })
  .refine(
    (data) =>
      data.role !== undefined ||
      data.isActive !== undefined ||
      data.planTier !== undefined ||
      data.aiMonthlyQuota !== undefined,
    { message: 'At least one field must be provided for update' }
  );

export const revokeSessionsBodySchema = z.object({
  reason: z.string().trim().max(200).optional(),
});

export const listSubscriptionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  tier: z.enum(['free', 'pro', 'enterprise']).optional(),
  billingStatus: z
    .enum(['unconfigured', 'complimentary', 'active', 'past_due', 'canceled'])
    .optional(),
  search: z.string().trim().max(100).optional(),
});

export const updateSubscriptionSchema = z
  .object({
    tier: z.enum(['free', 'pro', 'enterprise']).optional(),
    billingStatus: z
      .enum(['unconfigured', 'complimentary', 'active', 'past_due', 'canceled'])
      .optional(),
    provider: z.enum(['none', 'manual_entitlement', 'stripe', 'razorpay']).optional(),
    monthlyAiLimit: z.coerce.number().int().min(0).max(100000).optional(),
    currentPeriodStart: z.union([optionalDateString, z.null()]).optional(),
    currentPeriodEnd: z.union([optionalDateString, z.null()]).optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .refine(
    (data) =>
      data.tier !== undefined ||
      data.billingStatus !== undefined ||
      data.provider !== undefined ||
      data.monthlyAiLimit !== undefined ||
      data.currentPeriodStart !== undefined ||
      data.currentPeriodEnd !== undefined ||
      data.notes !== undefined,
    { message: 'At least one entitlement field must be provided' }
  );

export const aiUsageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  userId: objectIdSchema.optional(),
  feature: z.enum(['review_analyzer', 'comparison', 'assistant']).optional(),
  status: z
    .enum(['success', 'cached', 'fallback', 'timeout', 'quota_exceeded', 'error'])
    .optional(),
  startDate: optionalDateString,
  endDate: optionalDateString,
});

export const auditLogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  actor: z.string().trim().max(120).optional(),
  action: z.string().trim().max(80).optional(),
  severity: z.enum(['info', 'warning', 'critical']).optional(),
  targetType: z.string().trim().max(60).optional(),
  startDate: optionalDateString,
  endDate: optionalDateString,
});
