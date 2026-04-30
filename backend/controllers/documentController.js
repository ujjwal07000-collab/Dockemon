import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import Document from '../models/Document.js';
import DocumentHistory from '../models/DocumentHistory.js';
import { uploadsPath } from '../config/multer.js';
import {
  addLocalDocumentHistory,
  createLocalDocument,
  deleteLocalDocument,
  findLocalDocumentById,
  listLocalDocumentHistory,
  listLocalDocuments,
  updateLocalDocumentStatus
} from '../config/db.js';

// Helper function to add document history
async function addDocumentHistory(documentId, action, actor, note) {
  if (mongoose.connection.readyState !== 1) {
    await addLocalDocumentHistory(documentId, action, actor, note);
    return;
  }

  await DocumentHistory.create({
    documentId,
    action,
    actorId: actor.id,
    actorName: actor.username,
    actorRole: actor.role,
    note: note || ''
  });
}

// Get all documents
export const getAllDocuments = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json(await listLocalDocuments(req.user));
    }

    let documents;
    if (req.user.role === 'admin' || req.user.role === 'faculty') {
      documents = await Document.find().sort({ createdAt: -1 });
    } else {
      documents = await Document.find({
        uploadedByRole: { $in: ['admin', 'faculty'] }
      }).sort({ createdAt: -1 });
    }
    return res.json(documents);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch documents' });
  }
};

// Get document history
export const getDocumentHistory = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.json(await listLocalDocumentHistory());
    }

    const history = await DocumentHistory.find()
      .populate('documentId', 'title')
      .sort({ createdAt: -1 });
    
    const formattedHistory = history.map(h => ({
      id: h._id,
      documentId: h.documentId?._id,
      documentTitle: h.documentId?.title || 'Unknown document',
      action: h.action,
      actorId: h.actorId,
      actorName: h.actorName,
      actorRole: h.actorRole,
      note: h.note,
      timestamp: h.createdAt
    }));

    return res.json(formattedHistory);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch history' });
  }
};

// Upload document
export const uploadDocument = async (req, res) => {
  if (req.user.role === 'student') {
    return res.status(403).json({ error: 'Students are not allowed to upload documents' });
  }

  const title = String(req.body.title || '').trim();
  const description = String(req.body.description || '').trim();
  const department = String(req.body.department || '').trim();

  if (!title || !description || !department || !req.file) {
    return res.status(400).json({ error: 'Title, description, department, and document file are required' });
  }

  const fileUrl = `/uploads/${req.file.filename}`;

  try {
    if (mongoose.connection.readyState !== 1) {
      const document = await createLocalDocument({
        title,
        description,
        fileUrl,
        uploadedBy: req.user.id,
        uploadedByName: req.user.username,
        department,
        uploadedByRole: req.user.role
      });
      await addDocumentHistory(document._id, 'Uploaded', req.user, `${req.user.username} uploaded the document.`);
      return res.status(201).json({ message: 'Document uploaded successfully' });
    }

    const document = new Document({
      title,
      description,
      fileUrl,
      uploadedBy: req.user.id,
      uploadedByName: req.user.username,
      department,
      uploadedByRole: req.user.role
    });

    await document.save();
    await addDocumentHistory(document._id, 'Uploaded', req.user, `${req.user.username} uploaded the document.`);

    return res.status(201).json({ message: 'Document uploaded successfully' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to upload document' });
  }
};

// Delete document
export const deleteDocument = async (req, res) => {
  try {
    const document = mongoose.connection.readyState === 1
      ? await Document.findById(req.params.id)
      : await findLocalDocumentById(req.params.id);
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const uploadedBy = document.uploadedBy?.toString ? document.uploadedBy.toString() : document.uploadedBy;
    if (req.user.role === 'admin' || 
        (req.user.role === 'faculty' && uploadedBy === req.user.id)) {
      
      // Delete associated file if exists
      if (document.fileUrl) {
        const filePath = path.join(uploadsPath, path.basename(document.fileUrl));
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }

      if (mongoose.connection.readyState === 1) {
        await Document.findByIdAndDelete(req.params.id);
      } else {
        await deleteLocalDocument(req.params.id);
      }
      await addDocumentHistory(document._id, 'Deleted', req.user, `${req.user.username} deleted the document.`);

      return res.json({ message: 'Document deleted successfully' });
    }

    return res.status(403).json({ error: 'Not authorized to delete this document' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete document' });
  }
};

// Update document status
export const updateDocumentStatus = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admin can change document status' });
  }

  const { status } = req.body;
  const docId = req.params.id;

  try {
    const document = mongoose.connection.readyState === 1
      ? await Document.findById(docId)
      : await findLocalDocumentById(docId);
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (mongoose.connection.readyState !== 1) {
      await updateLocalDocumentStatus(docId, status);
      await addDocumentHistory(docId, status, req.user, `${req.user.username} changed status to ${status}.`);
      return res.json({ message: 'Status updated' });
    }

    document.status = status;
    await document.save();
    await addDocumentHistory(docId, status, req.user, `${req.user.username} changed status to ${status}.`);

    return res.json({ message: 'Status updated' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to update status' });
  }
};

export default { 
  getAllDocuments, 
  getDocumentHistory, 
  uploadDocument, 
  deleteDocument, 
  updateDocumentStatus,
  addDocumentHistory 
};
