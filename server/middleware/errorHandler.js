import multer from 'multer';

// Central Express error handler: always returns clean JSON { error: "..." }.
export const errorHandler = (err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: 'PDF is too large. Maximum allowed file size is 10 MB.',
      });
    }
    return res.status(400).json({ error: `Upload error: ${err.message}` });
  }

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid resource ID format.' });
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    const firstMessage = Object.values(err.errors)[0]?.message || 'Validation failed.';
    return res.status(400).json({ error: firstMessage });
  }

  // MongoDB duplicate key error (e.g., email already registered)
  if (err.code === 11000) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const statusCode = err.statusCode || 500;
  const message =
    err.isOperational || statusCode < 500
      ? err.message
      : 'Something went wrong on the server. Please try again.';

  if (statusCode >= 500) {
    console.error('Server error:', err);
  }

  return res.status(statusCode).json({ error: message });
};
