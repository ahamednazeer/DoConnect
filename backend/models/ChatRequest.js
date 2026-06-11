const mongoose = require('mongoose');

const chatRequestSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  recipientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined'],
    default: 'pending',
    required: true,
    index: true,
  },
  message: {
    type: String,
    trim: true,
    maxLength: 200,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  respondedAt: {
    type: Date,
  },
});

// Prevent duplicate requests
chatRequestSchema.index({ senderId: 1, recipientId: 1 }, { unique: true });

module.exports = mongoose.model('ChatRequest', chatRequestSchema);
