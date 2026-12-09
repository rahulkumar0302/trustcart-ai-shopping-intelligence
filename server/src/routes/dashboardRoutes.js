import { Router } from 'express';
import { getUserDashboard } from '../controllers/dashboardController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, getUserDashboard);

export default router;
