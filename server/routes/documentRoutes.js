import express from 'express';
import {
  uploadDocument,
  listDocuments,
  getDocument,
  deleteDocument,
} from '../controllers/documentController.js';
import { requireAuth } from '../middleware/auth.js';
import { uploadPdf } from '../middleware/upload.js';

const router = express.Router();

router.use(requireAuth);

router.post('/', uploadPdf.single('file'), uploadDocument);
router.get('/', listDocuments);
router.get('/:id', getDocument);
router.delete('/:id', deleteDocument);

export default router;
