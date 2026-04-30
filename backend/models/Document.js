import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  fileUrl: {
    type: String,
    default: ''
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  uploadedByName: {
    type: String,
    required: true
  },
  department: {
    type: String,
    default: 'General'
  },
  status: {
    type: String,
    enum: ['Submitted', 'Accepted', 'Rejected'],
    default: 'Submitted'
  },
  uploadedByRole: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

const Document = mongoose.model('Document', documentSchema);

export default Document;