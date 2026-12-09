import { Router } from 'express';
import {
  changePassword,
  forgotPassword,
  getAuthProviders,
  getMe,
  googleAuthCallback,
  googleAuthStart,
  googleTokenSignIn,
  login,
  register,
  resetPassword,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../validators/authValidators.js';

const router = Router();

router.get('/providers', getAuthProviders);
router.post('/register', authRateLimiter, validate({ body: registerSchema }), register);
router.post('/login', authRateLimiter, validate({ body: loginSchema }), login);
router.post('/forgot-password', authRateLimiter, validate({ body: forgotPasswordSchema }), forgotPassword);
router.post('/reset-password', authRateLimiter, validate({ body: resetPasswordSchema }), resetPassword);

router.get('/google', googleAuthStart);
router.get('/google/callback', googleAuthCallback);
router.post('/google/token', authRateLimiter, googleTokenSignIn);

router.get('/me', protect, getMe);
router.patch('/profile', protect, validate({ body: updateProfileSchema }), updateProfile);
router.patch('/password', protect, validate({ body: changePasswordSchema }), changePassword);

export default router;
