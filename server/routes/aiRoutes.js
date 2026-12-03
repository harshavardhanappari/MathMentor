import express from 'express';
import {
  summarizeDocument,
  getChatHistory,
  clearChatHistory,
  sendChatMessage,
  generateProblems,
  generateQuiz,
} from '../controllers/aiController.js';
import { requireAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.use(requireAuth);

router.post('/:id/summary', aiLimiter, summarizeDocument);
router.get('/:id/chat', getChatHistory);
router.delete('/:id/chat', clearChatHistory);
router.post('/:id/chat', aiLimiter, sendChatMessage);
router.post('/:id/problems', aiLimiter, generateProblems);
router.post('/:id/quiz', aiLimiter, generateQuiz);

export default router;
