const mongoose = require('mongoose');

const questionVoteSchema = new mongoose.Schema({
  question: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  value: {
    type: Number,
    required: true,
    enum: [1, -1], // 1 for upvote, -1 for downvote
  }
}, {
  timestamps: true
});

// Ensure one vote per user per question
questionVoteSchema.index({ question: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('QuestionVote', questionVoteSchema);
