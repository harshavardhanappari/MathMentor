import fs from 'fs/promises';
import path from 'path';
import Document from '../models/Document.js';
import ChatMessage from '../models/ChatMessage.js';
import QuizResult from '../models/QuizResult.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please select a PDF file to upload.', 400);
  }

  // Multer only trusts the browser's file type, so also check the real PDF signature ("%PDF-").
  const handle = await fs.open(req.file.path, 'r');
  const header = Buffer.alloc(5);
  try {
    await handle.read(header, 0, 5, 0);
  } finally {
    await handle.close();
  }
  if (header.toString() !== '%PDF-') {
    await fs.unlink(req.file.path);
    throw new AppError('This file is not a valid PDF.', 400);
  }

  const defaultTitle = path.basename(req.file.originalname, path.extname(req.file.originalname));
  const title = req.body.title?.trim() || defaultTitle || 'Untitled Document';

  const document = await Document.create({
    userId: req.user.id,
    title,
    fileName: req.file.originalname,
    filePath: req.file.path,
    fileSize: req.file.size,
  });

  res.status(201).json({ document });
});

export const listDocuments = asyncHandler(async (req, res) => {
  const documents = await Document.find({ userId: req.user.id }).sort({ createdAt: -1 });
  res.json({ documents });
});

export const getDocument = asyncHandler(async (req, res) => {
  const document = await Document.findOne({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!document) {
    throw new AppError('Document not found.', 404);
  }

  res.json({ document });
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const document = await Document.findOne({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!document) {
    throw new AppError('Document not found.', 404);
  }

  // Delete the physical PDF from server/uploads/ (ignore if already removed).
  try {
    await fs.unlink(document.filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error('Failed to delete file from disk:', err);
    }
  }

  // Clean up all associated chat history, quiz results, and the document record.
  await Promise.all([
    ChatMessage.deleteMany({ documentId: document._id, userId: req.user.id }),
    QuizResult.deleteMany({ documentId: document._id, userId: req.user.id }),
    Document.deleteOne({ _id: document._id, userId: req.user.id }),
  ]);

  res.json({ message: 'Document and all associated data deleted.' });
});
