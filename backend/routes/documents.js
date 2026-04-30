import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import upload from '../config/multer.js';
import { 
  getAllDocuments, 
  getDocumentHistory, 
  uploadDocument, 
  deleteDocument, 
  updateDocumentStatus 
} from '../controllers/documentController.js';

const router = express.Router();

// Get all documents
router.get('/', authenticateToken, getAllDocuments);

// Get document history
router.get('/history', authenticateToken, getDocumentHistory);

// Upload document
router.post('/', authenticateToken, upload.single('file'), uploadDocument);

// Delete document
router.delete('/:id', authenticateToken, deleteDocument);

// Update document status
router.patch('/:id/status', authenticateToken, updateDocumentStatus);

export default router;