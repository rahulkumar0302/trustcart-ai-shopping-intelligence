import { Router } from 'express';
import {
  categorySchema,
  createCategory,
  deleteCategory,
  getAdminAnalytics,
  listAdminProducts,
  listAdminUsers,
  listCategoriesAdmin,
  listModerationReviews,
  moderateReview,
  moderateReviewSchema,
  updateAdminUser,
  updateCategory,
  updateUserAdminSchema,
} from '../controllers/adminController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { userIdParamSchema } from '../validators/superAdminValidators.js';

const router = Router();

router.use(protect, requireRole('admin', 'super_admin'));

router.get('/analytics', getAdminAnalytics);

router.get('/users', listAdminUsers);
router.patch(
  '/users/:id',
  validate({ params: userIdParamSchema, body: updateUserAdminSchema }),
  updateAdminUser
);

router.get('/products', listAdminProducts);

router.get('/categories', listCategoriesAdmin);
router.post('/categories', validate({ body: categorySchema }), createCategory);
router.patch(
  '/categories/:id',
  validate({ params: userIdParamSchema, body: categorySchema.partial() }),
  updateCategory
);
router.delete('/categories/:id', validate({ params: userIdParamSchema }), deleteCategory);

router.get('/reviews', listModerationReviews);
router.patch(
  '/reviews/:id/moderate',
  validate({ params: userIdParamSchema, body: moderateReviewSchema }),
  moderateReview
);

export default router;
