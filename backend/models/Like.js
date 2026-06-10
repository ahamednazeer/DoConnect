const mongoose = require('mongoose');

const likeSchema = new mongoose.Schema({
  answerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Answer',
    required: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Compound unique index
likeSchema.index({ answerId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('Like', likeSchema);
