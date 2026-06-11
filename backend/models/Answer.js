const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  questionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question',
    required: true,
    index: true,
  },
  content: {
    type: String,
    required: true,
    trim: true,
    minLength: 1,
    maxLength: 10000,
  },
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  approvalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
    required: true,
    index: true,
  },
  likeCount: {
    type: Number,
    default: 0,
    min: 0,
  },
  images: [{
    type: String, // URL to uploaded images
  }],
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  editedAt: {
    type: Date,
  },
});

// Indexes
answerSchema.index({ questionId: 1, approvalStatus: 1, createdAt: 1 });

// Update timestamp
answerSchema.pre('save', async function() {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('Answer', answerSchema);
