import { Router } from 'express';
import {
  exportSuperAdminAuditLogs,
  exportSuperAdminProducts,
  getSuperAdminAiUsage,
  getSuperAdminOverview,
  getSuperAdminSecuritySummary,
  importSuperAdminProducts,
  listSuperAdminAuditLogs,
  listSuperAdminProducts,
  listSuperAdminSubscriptions,
  listSuperAdminUsers,
  revokeSuperAdminUserSessions,
  updateSuperAdminSubscription,
  updateSuperAdminUser,
} from '../controllers/superAdminController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  aiUsageQuerySchema,
  auditLogQuerySchema,
  exportSuperAdminProductsQuerySchema,
  importSuperAdminProductsSchema,
  listSubscriptionsQuerySchema,
  listSuperAdminProductsQuerySchema,
  listSuperAdminUsersQuerySchema,
  revokeSessionsBodySchema,
  subscriptionUserParamSchema,
  updateSubscriptionSchema,
  updateSuperAdminUserSchema,
  userIdParamSchema,
} from '../validators/superAdminValidators.js';

const router = Router();

router.use(protect, requireRole('super_admin'));

router.get('/overview', getSuperAdminOverview);

router.get('/users', validate({ query: listSuperAdminUsersQuerySchema }), listSuperAdminUsers);
router.patch(
  '/users/:id',
  validate({ params: userIdParamSchema, body: updateSuperAdminUserSchema }),
  updateSuperAdminUser
);
router.post(
  '/users/:id/revoke-sessions',
  validate({ params: userIdParamSchema, body: revokeSessionsBodySchema }),
  revokeSuperAdminUserSessions
);

router.get(
  '/subscriptions',
  validate({ query: listSubscriptionsQuerySchema }),
  listSuperAdminSubscriptions
);
router.patch(
  '/subscriptions/:userId',
  validate({ params: subscriptionUserParamSchema, body: updateSubscriptionSchema }),
  updateSuperAdminSubscription
);

router.get('/ai-usage', validate({ query: aiUsageQuerySchema }), getSuperAdminAiUsage);

router.get('/audit-logs', validate({ query: auditLogQuerySchema }), listSuperAdminAuditLogs);
router.get(
  '/audit-logs/export',
  validate({ query: auditLogQuerySchema }),
  exportSuperAdminAuditLogs
);

router.get('/security-summary', getSuperAdminSecuritySummary);

router.get(
  '/products',
  validate({ query: listSuperAdminProductsQuerySchema }),
  listSuperAdminProducts
);
router.post(
  '/products/import',
  validate({ body: importSuperAdminProductsSchema }),
  importSuperAdminProducts
);
router.get(
  '/products/export',
  validate({ query: exportSuperAdminProductsQuerySchema }),
  exportSuperAdminProducts
);

export default router;
