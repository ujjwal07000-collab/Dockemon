import mongoose from 'mongoose';

const documentHistorySchema = new mongoose.Schema({
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: true
  },
  action: {
    type: String,
    required: true
  },
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  actorName: {
    type: String,
    required: true
  },
  actorRole: {
    type: String,
    required: true
  },
  note: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

const DocumentHistory = mongoose.model('DocumentHistory', documentHistorySchema);

export default DocumentHistory;