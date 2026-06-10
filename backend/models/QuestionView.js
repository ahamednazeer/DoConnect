const mongoose = require('mongoose');

const questionViewSchema = new mongoose.Schema({
  questionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question',
    required: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  viewedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

// Compound unique index - one view record per user per question
questionViewSchema.index({ questionId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('QuestionView', questionViewSchema);
