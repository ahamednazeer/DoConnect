const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    minLength: 1,
    maxLength: 200,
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
  isResolved: {
    type: Boolean,
    default: false,
    index: true,
  },
  acceptedAnswerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Answer',
  },
  views: {
    type: Number,
    default: 0,
    min: 0,
  },
  upvotes: {
    type: Number,
    default: 0,
    min: 0,
  },
  downvotes: {
    type: Number,
    default: 0,
    min: 0,
  },
  voteScore: {
    type: Number,
    default: 0,
    index: true,
  },
  tags: [{
    type: String,
    trim: true,
  }],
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
questionSchema.index({ title: 'text', content: 'text' });
questionSchema.index({ authorId: 1, createdAt: -1 });
questionSchema.index({ approvalStatus: 1, createdAt: -1 });

// Update timestamp
questionSchema.pre('save', async function() {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model('Question', questionSchema);
