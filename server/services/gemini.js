import fs from 'fs/promises';
import { GoogleGenAI, Type } from '@google/genai';
import { AppError } from '../utils/AppError.js';
import { parseJsonSafe } from '../utils/parseJsonSafe.js';

const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const MAX_RETRIES = 3;

const getClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AppError('GEMINI_API_KEY is not configured on the server.', 500);
  }
  return new GoogleGenAI({ apiKey });
};

const getModelName = () => process.env.GEMINI_MODEL || DEFAULT_MODEL;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Checks whether an error from Gemini is transient (429 rate limit or 503 overloaded).
const isRetryableError = (err) => {
  const status = err?.status || err?.code || err?.response?.status;
  if (status === 429 || status === 503) return true;
  const msg = String(err?.message || '').toLowerCase();
  return msg.includes('429') || msg.includes('503') || msg.includes('resource_exhausted');
};

// Reads the PDF from disk and converts it to an inline base64 part for Gemini.
// No chunking or RAG is used: Gemini reads the entire PDF natively, preserving math notation.
const loadPdfPart = async (filePath) => {
  try {
    const fileBuffer = await fs.readFile(filePath);
    return {
      inlineData: {
        data: fileBuffer.toString('base64'),
        mimeType: 'application/pdf',
      },
    };
  } catch (err) {
    if (err.code === 'ENOENT') {
      throw new AppError('The PDF file could not be found on disk. Please re-upload it.', 404);
    }
    throw err;
  }
};

// Calls Gemini with exponential backoff retries on 429/503 errors.
const callGeminiWithRetry = async (params) => {
  const ai = getClient();
  const model = getModelName();

  let lastError;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        ...params,
      });
      return response.text;
    } catch (err) {
      lastError = err;
      if (isRetryableError(err) && attempt < MAX_RETRIES - 1) {
        const delayMs = 1000 * Math.pow(2, attempt); // 1s, 2s, 4s
        await sleep(delayMs);
        continue;
      }
      break;
    }
  }

  if (isRetryableError(lastError)) {
    throw new AppError(
      'Gemini AI is currently busy or rate-limited. Please wait a moment and try again.',
      503
    );
  }

  throw new AppError(
    lastError?.message || 'Failed to get a response from Gemini AI.',
    502
  );
};

// Response schemas for Gemini JSON mode so outputs always match our expected structure.
const summarySchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    keyConcepts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    formulas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          latex: { type: Type.STRING },
          description: { type: Type.STRING },
        },
        required: ['name', 'latex', 'description'],
      },
    },
  },
  required: ['summary', 'keyConcepts', 'formulas'],
};

const problemsSchema = {
  type: Type.OBJECT,
  properties: {
    problems: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          hint: { type: Type.STRING },
          solution: { type: Type.STRING },
          topic: { type: Type.STRING },
          difficulty: { type: Type.STRING },
        },
        required: ['question', 'hint', 'solution', 'topic', 'difficulty'],
      },
    },
  },
  required: ['problems'],
};

const quizSchema = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          options: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          correctIndex: { type: Type.INTEGER },
          explanation: { type: Type.STRING },
          topic: { type: Type.STRING },
        },
        required: ['question', 'options', 'correctIndex', 'explanation', 'topic'],
      },
    },
  },
  required: ['questions'],
};

export const generateDocumentSummary = async ({ filePath, systemPrompt, mode }) => {
  const pdfPart = await loadPdfPart(filePath);
  const rawText = await callGeminiWithRetry({
    contents: [
      {
        role: 'user',
        parts: [
          pdfPart,
          { text: `Generate a ${mode} summary, key concepts, and formula sheet for this PDF.` },
        ],
      },
    ],
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: 'application/json',
      responseSchema: summarySchema,
    },
  });

  return parseJsonSafe(rawText);
};

export const generateChatReply = async ({ filePath, systemPrompt, history, message }) => {
  const pdfPart = await loadPdfPart(filePath);

  // Format the last 10 messages as conversation context alongside the PDF.
  const formattedHistory = history.map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content }],
  }));

  const contents = [
    {
      role: 'user',
      parts: [pdfPart, { text: 'Use this PDF document as the source of truth for our conversation.' }],
    },
    {
      role: 'model',
      parts: [{ text: 'Understood. I have read the PDF and will answer strictly from it with LaTeX math.' }],
    },
    ...formattedHistory,
    {
      role: 'user',
      parts: [{ text: message }],
    },
  ];

  const reply = await callGeminiWithRetry({
    contents,
    config: {
      systemInstruction: systemPrompt,
    },
  });

  if (!reply) {
    throw new AppError('Gemini returned an empty reply. Please try again.', 502);
  }
  return reply;
};

export const generatePracticeProblems = async ({ filePath, systemPrompt, topic, difficulty, count }) => {
  const pdfPart = await loadPdfPart(filePath);
  const rawText = await callGeminiWithRetry({
    contents: [
      {
        role: 'user',
        parts: [
          pdfPart,
          {
            text: `Create ${count} ${difficulty} practice problems${topic ? ` on "${topic}"` : ''} from this PDF.`,
          },
        ],
      },
    ],
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: 'application/json',
      responseSchema: problemsSchema,
    },
  });

  return parseJsonSafe(rawText);
};

export const generateQuizQuestions = async ({ filePath, systemPrompt, topic, difficulty, count }) => {
  const pdfPart = await loadPdfPart(filePath);
  const rawText = await callGeminiWithRetry({
    contents: [
      {
        role: 'user',
        parts: [
          pdfPart,
          {
            text: `Create ${count} ${difficulty} multiple-choice quiz questions${topic ? ` on "${topic}"` : ''} from this PDF.`,
          },
        ],
      },
    ],
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: 'application/json',
      responseSchema: quizSchema,
    },
  });

  return parseJsonSafe(rawText);
};
