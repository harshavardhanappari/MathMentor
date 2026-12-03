import { AppError } from './AppError.js';

// Safely parses JSON from Gemini, stripping markdown ```json fences if present.
export const parseJsonSafe = (rawText) => {
  if (!rawText || typeof rawText !== 'string') {
    throw new AppError('The AI returned an empty response. Please try again.', 502);
  }

  const trimmed = rawText.trim();
  const stripped = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(stripped);
  } catch {
    // Fallback: extract the first JSON object or array block if extra text surrounds it.
    const firstBrace = stripped.indexOf('{');
    const lastBrace = stripped.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(stripped.slice(firstBrace, lastBrace + 1));
      } catch {
        // Fall through to error below.
      }
    }
    throw new AppError(
      'The AI returned an invalid format instead of valid JSON. Please try again.',
      502
    );
  }
};
