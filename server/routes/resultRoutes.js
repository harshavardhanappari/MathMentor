import express from 'express';
import { saveQuizResult, getQuizResults } from '../controllers/resultController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth);

router.post('/quiz', saveQuizResult);
router.get('/quiz', getQuizResults);

export default router;
