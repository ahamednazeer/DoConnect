const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reporterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  contentType: {
    type: String,
    enum: ['question', 'answer', 'comment'],
    required: true,
  },
  contentId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    index: true,
  },
  reason: {
    type: String,
    enum: ['spam', 'inappropriate', 'harassment', 'misinformation', 'other'],
    required: true,
  },
  description: {
    type: String,
    maxLength: 500,
  },
  status: {
    type: String,
    enum: ['pending', 'reviewed', 'resolved', 'dismissed'],
    default: 'pending',
    index: true,
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  reviewedAt: {
    type: Date,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

// Compound index
reportSchema.index({ contentType: 1, contentId: 1, reporterId: 1 });

module.exports = mongoose.model('Report', reportSchema);
