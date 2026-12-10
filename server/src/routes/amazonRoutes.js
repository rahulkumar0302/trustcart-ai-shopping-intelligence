import { Router } from 'express';
import {
  getAmazonProductByAsin,
  getAmazonStatus,
  importAmazonProductByAsin,
  searchAmazonProducts,
} from '../controllers/amazonController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { amazonRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  amazonImportBodySchema,
  amazonSearchQuerySchema,
  asinParamsSchema,
} from '../validators/amazonValidators.js';

const router = Router();

router.get('/status', getAmazonStatus);

router.get(
  '/search',
  protect,
  amazonRateLimiter,
  validate({ query: amazonSearchQuerySchema }),
  searchAmazonProducts
);

router.get(
  '/items/:asin',
  protect,
  amazonRateLimiter,
  validate({ params: asinParamsSchema }),
  getAmazonProductByAsin
);

router.post(
  '/items/:asin/import',
  protect,
  requireRole('admin', 'super_admin'),
  amazonRateLimiter,
  validate({ params: asinParamsSchema, body: amazonImportBodySchema }),
  importAmazonProductByAsin
);

export default router;
