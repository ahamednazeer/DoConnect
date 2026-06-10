const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  answerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Answer',
    required: true,
    index: true,
  },
  authorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  content: {
    type: String,
    required: true,
    trim: true,
    minLength: 1,
    maxLength: 5000,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

// Index
commentSchema.index({ answerId: 1, createdAt: 1 });

module.exports = mongoose.model('Comment', commentSchema);
