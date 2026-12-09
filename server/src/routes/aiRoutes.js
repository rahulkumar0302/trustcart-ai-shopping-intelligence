import { Router } from 'express';
import {
  analyzeReviewsController,
  assistantChatSchema,
  chatWithAssistant,
  compareProductsController,
  compareSchema,
  deleteChatSession,
  getChatSession,
  getComparisonHistory,
  getProductAnalysisHistory,
  getUserAnalyses,
  listChatSessions,
} from '../controllers/aiController.js';
import { optionalAuth, protect } from '../middleware/auth.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';

const router = Router();

// Module 3: AI Review Analyzer
router.post('/reviews/:productId/analyze', optionalAuth, aiRateLimiter, analyzeReviewsController);
router.get('/reviews/:productId/history', getProductAnalysisHistory);
router.get('/analyses', protect, getUserAnalyses);

// Module 4: Product Comparison
router.post('/compare', optionalAuth, aiRateLimiter, validate({ body: compareSchema }), compareProductsController);
router.get('/compare/history', protect, getComparisonHistory);

// Module 5: AI Shopping Assistant
router.get('/assistant/sessions', protect, listChatSessions);
router.get('/assistant/sessions/:id', protect, getChatSession);
router.delete('/assistant/sessions/:id', protect, deleteChatSession);
router.post('/assistant/chat', protect, aiRateLimiter, validate({ body: assistantChatSchema }), chatWithAssistant);

export default router;
