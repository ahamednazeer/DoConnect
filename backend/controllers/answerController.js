const Answer = require('../models/Answer');
const Question = require('../models/Question');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const User = require('../models/User');
const { notifyNewAnswer } = require('../services/emailService');
const { notifyQuestionAnswer, notifyAnswerComment, notifyAnswerLike } = require('../services/notificationService');

// Create answer
exports.createAnswer = async (req, res, next) => {
  try {
    const { questionId, content } = req.body;

    // Validate content
    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Content cannot be empty'
        }
      });
    }

    if (content.length > 10000) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Content exceeds maximum length'
        }
      });
    }

    // Check if question exists
    const question = await Question.findById(questionId);

    if (!question) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Question not found'
        }
      });
    }

    // Check if question is resolved
    if (question.isResolved) {
      return res.status(403).json({
        error: {
          code: 403,
          message: 'Cannot answer resolved discussion'
        }
      });
    }

    const answer = new Answer({
      questionId,
      content: content.trim(),
      authorId: req.user.userId,
      approvalStatus: 'pending'
    });

    await answer.save();

    // Send email notification to admins
    const author = await User.findById(req.user.userId).select('username email');
    notifyNewAnswer(answer, question, author).catch(err => console.error('Email notification failed:', err));

    // Send in-app notification to question author (only if approved)
    if (answer.approvalStatus === 'approved') {
      notifyQuestionAnswer(question, answer, author).catch(err => console.error('Notification failed:', err));
    }

    res.status(201).json({
      success: true,
      data: {
        answerId: answer._id,
        questionId: answer.questionId,
        approvalStatus: answer.approvalStatus,
        createdAt: answer.createdAt
      }
    });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Question not found'
        }
      });
    }
    next(error);
  }
};

// Like answer
exports.likeAnswer = async (req, res, next) => {
  try {
    const answerId = req.params.id;
    const userId = req.user.userId;

    // Check if answer exists
    const answer = await Answer.findById(answerId);
    if (!answer) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Answer not found'
        }
      });
    }

    // Check if already liked
    const existingLike = await Like.findOne({ answerId, userId });
    if (existingLike) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Already liked'
        }
      });
    }

    // Create like
    await Like.create({ answerId, userId });

    // Increment like count
    answer.likeCount += 1;
    await answer.save();

    // Update reputation (+5 for like)
    await User.findByIdAndUpdate(answer.authorId, { $inc: { reputation: 5 } });

    // Send notification to answer author
    const liker = await User.findById(userId).select('username');
    notifyAnswerLike(answer, userId, liker.username).catch(err => console.error('Notification failed:', err));

    res.status(200).json({
      success: true,
      data: {
        answerId: answer._id,
        likeCount: answer.likeCount,
        isLiked: true
      }
    });
  } catch (error) {
    next(error);
  }
};

// Unlike answer
exports.unlikeAnswer = async (req, res, next) => {
  try {
    const answerId = req.params.id;
    const userId = req.user.userId;

    // Check if answer exists
    const answer = await Answer.findById(answerId);
    if (!answer) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Answer not found'
        }
      });
    }

    // Remove like
    const result = await Like.deleteOne({ answerId, userId });

    if (result.deletedCount === 0) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Not liked'
        }
      });
    }

    // Decrement like count
    answer.likeCount = Math.max(0, answer.likeCount - 1);
    await answer.save();

    // Update reputation (-5 for unlike)
    await User.findByIdAndUpdate(answer.authorId, { $inc: { reputation: -5 } });

    res.status(200).json({
      success: true,
      data: {
        answerId: answer._id,
        likeCount: answer.likeCount,
        isLiked: false
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get comments for answer
exports.getComments = async (req, res, next) => {
  try {
    const answerId = req.params.id;

    const comments = await Comment.find({ answerId })
      .sort({ createdAt: 1 })
      .populate('authorId', 'username')
      .lean();

    const formattedComments = comments.map(c => ({
      commentId: c._id,
      content: c.content,
      author: {
        userId: c.authorId._id,
        username: c.authorId.username
      },
      createdAt: c.createdAt
    }));

    res.status(200).json({
      success: true,
      data: {
        comments: formattedComments
      }
    });
  } catch (error) {
    next(error);
  }
};

// Add comment to answer
exports.addComment = async (req, res, next) => {
  try {
    const answerId = req.params.id;
    const { content } = req.body;

    // Validate
    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Content cannot be empty'
        }
      });
    }

    if (content.length > 5000) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Content exceeds maximum length'
        }
      });
    }

    // Check if answer exists
    const answer = await Answer.findById(answerId);
    if (!answer) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Answer not found'
        }
      });
    }

    const comment = new Comment({
      answerId,
      authorId: req.user.userId,
      content: content.trim()
    });

    await comment.save();
    await comment.populate('authorId', 'username');

    // Send notification to answer author
    const commentAuthor = await User.findById(req.user.userId).select('username');
    notifyAnswerComment(answer, comment, commentAuthor).catch(err => console.error('Notification failed:', err));

    res.status(201).json({
      success: true,
      data: {
        commentId: comment._id,
        answerId: comment.answerId,
        content: comment.content,
        author: {
          userId: comment.authorId._id,
          username: comment.authorId.username
        },
        createdAt: comment.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// Edit answer (only author can edit within 5 minutes)
exports.editAnswer = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    const answer = await Answer.findById(id);
    if (!answer) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Answer not found'
        }
      });
    }

    // Check if user is the author
    if (answer.authorId.toString() !== req.user.userId) {
      return res.status(403).json({
        error: {
          code: 403,
          message: 'Only answer author can edit'
        }
      });
    }

    // Check if edit time window has passed (5 minutes)
    const minutesSinceCreation = (Date.now() - answer.createdAt) / (1000 * 60);
    if (minutesSinceCreation > 5 && req.user.role !== 'admin') {
      return res.status(403).json({
        error: {
          code: 403,
          message: 'Edit time limit exceeded (5 minutes)'
        }
      });
    }

    // Update content
    if (content) answer.content = content.trim();
    answer.editedAt = Date.now();

    await answer.save();

    res.json({
      success: true,
      data: {
        answerId: answer._id,
        content: answer.content,
        editedAt: answer.editedAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// Delete answer (only author or admin)
exports.deleteAnswer = async (req, res, next) => {
  try {
    const { id } = req.params;

    const answer = await Answer.findById(id);
    if (!answer) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Answer not found'
        }
      });
    }

    // Check if user is the author or admin
    const isAuthor = answer.authorId.toString() === req.user.userId;
    const isAdmin = req.user.role === 'admin';

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({
        error: {
          code: 403,
          message: 'Only answer author or admin can delete'
        }
      });
    }

    // Delete related data
    const Comment = require('../models/Comment');
    const Like = require('../models/Like');
    await Comment.deleteMany({ answerId: id });
    await Like.deleteMany({ answerId: id });
    await Answer.findByIdAndDelete(id);

    res.json({
      success: true,
      data: {
        message: 'Answer deleted successfully'
      }
    });
  } catch (error) {
    next(error);
  }
};
