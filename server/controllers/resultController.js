import Document from '../models/Document.js';
import QuizResult from '../models/QuizResult.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const saveQuizResult = asyncHandler(async (req, res) => {
  const { documentId, difficulty, score, total, topicBreakdown } = req.body;

  if (!documentId) {
    throw new AppError('documentId is required.', 400);
  }
  if (!['easy', 'medium', 'hard'].includes(difficulty)) {
    throw new AppError('Invalid difficulty level.', 400);
  }
  if (typeof score !== 'number' || typeof total !== 'number' || total < 1 || score < 0 || score > total) {
    throw new AppError('Invalid score or total.', 400);
  }

  // Ensure the document belongs to the logged-in user.
  const doc = await Document.findOne({ _id: documentId, userId: req.user.id });
  if (!doc) {
    throw new AppError('Document not found.', 404);
  }

  const result = await QuizResult.create({
    userId: req.user.id,
    documentId: doc._id,
    difficulty,
    score,
    total,
    topicBreakdown: Array.isArray(topicBreakdown) ? topicBreakdown : [],
  });

  res.status(201).json({ result });
});

export const getQuizResults = asyncHandler(async (req, res) => {
  const results = await QuizResult.find({ userId: req.user.id })
    .populate('documentId', 'title')
    .sort({ createdAt: 1 });

  res.json({ results });
});
