import { Router } from 'express';
import {
  addReview,
  createProduct,
  deleteProduct,
  flagReview,
  getProductById,
  getProductMetadata,
  getProductPriceIntelligence,
  listProducts,
  updateProduct,
} from '../controllers/productController.js';
import { optionalAuth, protect, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import amazonRoutes from './amazonRoutes.js';
import {
  createProductSchema,
  createReviewSchema,
  flagReviewSchema,
  productQuerySchema,
  updateProductSchema,
} from '../validators/productValidators.js';

const router = Router();

router.get('/meta', getProductMetadata);
router.use('/amazon', amazonRoutes);
router.get('/', validate({ query: productQuerySchema }), listProducts);
router.get('/:id', optionalAuth, getProductById);
router.get('/:id/price-intelligence', getProductPriceIntelligence);

router.post('/', protect, requireRole('admin', 'super_admin'), validate({ body: createProductSchema }), createProduct);
router.patch('/:id', protect, requireRole('admin', 'super_admin'), validate({ body: updateProductSchema }), updateProduct);
router.delete('/:id', protect, requireRole('admin', 'super_admin'), deleteProduct);

router.post('/:id/reviews', protect, validate({ body: createReviewSchema }), addReview);
router.post('/reviews/:reviewId/flag', protect, validate({ body: flagReviewSchema }), flagReview);

export default router;
