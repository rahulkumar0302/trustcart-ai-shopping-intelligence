import { Router } from 'express';
import {
  addToWishlist,
  checkWishlistAlerts,
  listWishlist,
  removeFromWishlist,
  updateWishlistItem,
  wishlistUpdateSchema,
  wishlistUpsertSchema,
} from '../controllers/wishlistController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.get('/', listWishlist);
router.post('/', validate({ body: wishlistUpsertSchema }), addToWishlist);
router.post('/check-alerts', checkWishlistAlerts);
router.patch('/:id', validate({ body: wishlistUpdateSchema }), updateWishlistItem);
router.delete('/:id', removeFromWishlist);

export default router;
