import Document from '../models/Document.js';
import ChatMessage from '../models/ChatMessage.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  buildSummaryPrompt,
  buildChatSystemPrompt,
  buildProblemsPrompt,
  buildQuizPrompt,
} from '../prompts/mathPrompts.js';
import {
  generateDocumentSummary,
  generateChatReply,
  generatePracticeProblems,
  generateQuizQuestions,
} from '../services/gemini.js';

const findOwnedDocument = async (documentId, userId) => {
  const doc = await Document.findOne({ _id: documentId, userId });
  if (!doc) {
    throw new AppError('Document not found.', 404);
  }
  return doc;
};

export const summarizeDocument = asyncHandler(async (req, res) => {
  const mode = req.body?.mode === 'beginner' ? 'beginner' : 'exam';
  const forceRefresh = req.body?.refresh === true;

  const doc = await findOwnedDocument(req.params.id, req.user.id);

  const cached = doc.summaryCache?.[mode];
  if (!forceRefresh && cached?.summary) {
    return res.json({
      summary: cached.summary,
      keyConcepts: cached.keyConcepts || [],
      formulas: cached.formulas || [],
      cached: true,
    });
  }

  const result = await generateDocumentSummary({
    filePath: doc.filePath,
    systemPrompt: buildSummaryPrompt(mode),
    mode,
  });

  const payload = {
    summary: result.summary || '',
    keyConcepts: Array.isArray(result.keyConcepts) ? result.keyConcepts : [],
    formulas: Array.isArray(result.formulas) ? result.formulas : [],
    updatedAt: new Date(),
  };

  doc.summaryCache = doc.summaryCache || {};
  doc.summaryCache[mode] = payload;
  await doc.save();

  res.json({
    summary: payload.summary,
    keyConcepts: payload.keyConcepts,
    formulas: payload.formulas,
    cached: false,
  });
});

export const getChatHistory = asyncHandler(async (req, res) => {
  const doc = await findOwnedDocument(req.params.id, req.user.id);
  const messages = await ChatMessage.find({
    documentId: doc._id,
    userId: req.user.id,
  }).sort({ createdAt: 1, _id: 1 });

  res.json({ messages });
});

export const clearChatHistory = asyncHandler(async (req, res) => {
  const doc = await findOwnedDocument(req.params.id, req.user.id);
  await ChatMessage.deleteMany({
    documentId: doc._id,
    userId: req.user.id,
  });

  res.json({ message: 'Chat history cleared.' });
});

export const sendChatMessage = asyncHandler(async (req, res) => {
  const message = req.body?.message?.trim();
  if (!message) {
    throw new AppError('Please enter a question before sending.', 400);
  }

  const doc = await findOwnedDocument(req.params.id, req.user.id);

  // Load the last 10 messages in chronological order as conversation context.
  const recentMessages = await ChatMessage.find({
    documentId: doc._id,
    userId: req.user.id,
  })
    .sort({ createdAt: -1, _id: -1 }) // _id breaks ties: both messages are saved in the same millisecond
    .limit(10);

  const history = recentMessages.reverse();

  const reply = await generateChatReply({
    filePath: doc.filePath,
    systemPrompt: buildChatSystemPrompt(),
    history,
    message,
  });

  await ChatMessage.insertMany([
    {
      userId: req.user.id,
      documentId: doc._id,
      role: 'user',
      content: message,
    },
    {
      userId: req.user.id,
      documentId: doc._id,
      role: 'assistant',
      content: reply,
    },
  ]);

  res.json({ reply });
});

export const generateProblems = asyncHandler(async (req, res) => {
  const difficulty = ['easy', 'medium', 'hard'].includes(req.body?.difficulty)
    ? req.body.difficulty
    : 'medium';
  const rawCount = Number(req.body?.count) || 3;
  const count = Math.min(Math.max(rawCount, 1), 10);
  const topic = req.body?.topic?.trim() || '';

  const doc = await findOwnedDocument(req.params.id, req.user.id);

  const result = await generatePracticeProblems({
    filePath: doc.filePath,
    systemPrompt: buildProblemsPrompt({ topic, difficulty, count }),
    topic,
    difficulty,
    count,
  });

  res.json({
    problems: Array.isArray(result.problems) ? result.problems : [],
  });
});

export const generateQuiz = asyncHandler(async (req, res) => {
  const difficulty = ['easy', 'medium', 'hard'].includes(req.body?.difficulty)
    ? req.body.difficulty
    : 'medium';
  const rawCount = Number(req.body?.count) || 5;
  const count = Math.min(Math.max(rawCount, 1), 15);
  const topic = req.body?.topic?.trim() || '';

  const doc = await findOwnedDocument(req.params.id, req.user.id);

  const result = await generateQuizQuestions({
    filePath: doc.filePath,
    systemPrompt: buildQuizPrompt({ topic, difficulty, count }),
    topic,
    difficulty,
    count,
  });

  // Keep only well-formed questions: exactly 4 options and a correctIndex between 0 and 3.
  const questions = (Array.isArray(result.questions) ? result.questions : []).filter(
    (q) =>
      q &&
      typeof q.question === 'string' &&
      Array.isArray(q.options) &&
      q.options.length === 4 &&
      Number.isInteger(q.correctIndex) &&
      q.correctIndex >= 0 &&
      q.correctIndex <= 3
  );
  if (questions.length === 0) {
    throw new AppError('The AI did not return usable quiz questions. Please try again.', 502);
  }

  res.json({ questions });
});
