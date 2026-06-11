const User = require('../models/User');
const Question = require('../models/Question');
const Answer = require('../models/Answer');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const mongoose = require('mongoose');
const { notifyContentApproval } = require('../services/notificationService');

// Get all users
exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, role = 'all', isActive = 'all' } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const filter = {};
    if (role !== 'all') filter.role = role;
    if (isActive !== 'all') filter.isActive = isActive === 'true';

    const users = await User.find(filter)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip)
      .lean();

    const total = await User.countDocuments(filter);
    const totalPages = Math.ceil(total / parseInt(limit));

    res.status(200).json({
      success: true,
      data: {
        users: users.map(u => ({
          userId: u._id,
          username: u.username,
          email: u.email,
          role: u.role,
          isActive: u.isActive,
          createdAt: u.createdAt
        })),
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: total,
          hasNext: parseInt(page) < totalPages,
          hasPrev: parseInt(page) > 1
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// Update user
exports.updateUser = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const updates = {};

    if (req.body.username) updates.username = req.body.username;
    if (req.body.email) updates.email = req.body.email.toLowerCase();
    if (req.body.role) updates.role = req.body.role;
    if (typeof req.body.isActive === 'boolean') updates.isActive = req.body.isActive;

    const user = await User.findByIdAndUpdate(
      userId,
      updates,
      { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'User not found'
        }
      });
    }

    res.status(200).json({
      success: true,
      data: {
        userId: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get approval queue
exports.getApprovalQueue = async (req, res, next) => {
  try {
    const { type = 'all', status = 'pending' } = req.query;

    let questions = [];
    let answers = [];

    // Build status filter - can be 'pending', 'rejected', or 'all'
    const statusFilter = status === 'all' ? {} : { approvalStatus: status };

    if (type === 'all' || type === 'questions') {
      questions = await Question.find(statusFilter)
        .sort({ createdAt: -1 })
        .populate('authorId', 'username')
        .lean();
    }

    if (type === 'all' || type === 'answers') {
      answers = await Answer.find(statusFilter)
        .sort({ createdAt: -1 })
        .populate('authorId', 'username')
        .populate('questionId', 'title')
        .lean();
    }

    res.status(200).json({
      success: true,
      data: {
        questions: questions.map(q => ({
          questionId: q._id,
          title: q.title,
          content: q.content,
          tags: q.tags,
          images: q.images,
          approvalStatus: q.approvalStatus,
          author: { userId: q.authorId._id, username: q.authorId.username },
          createdAt: q.createdAt
        })),
        answers: answers.map(a => ({
          answerId: a._id,
          questionId: a.questionId._id,
          questionTitle: a.questionId.title,
          content: a.content,
          approvalStatus: a.approvalStatus,
          author: { userId: a.authorId._id, username: a.authorId.username },
          createdAt: a.createdAt
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

// Approve/Reject question
exports.approveQuestion = async (req, res, next) => {
  try {
    const { approvalStatus } = req.body;

    if (!['approved', 'rejected'].includes(approvalStatus)) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Invalid approval status'
        }
      });
    }

    const question = await Question.findByIdAndUpdate(
      req.params.id,
      { approvalStatus },
      { new: true }
    );

    if (!question) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Question not found'
        }
      });
    }

    // Update reputation (+10 for approved question)
    if (approvalStatus === 'approved') {
      await User.findByIdAndUpdate(question.authorId, { $inc: { reputation: 10 } });
    }

    // Send notification to author
    notifyContentApproval(
      question.authorId, 
      'question', 
      approvalStatus, 
      question.title, 
      question._id
    ).catch(err => console.error('Notification failed:', err));

    res.status(200).json({
      success: true,
      data: {
        questionId: question._id,
        approvalStatus: question.approvalStatus
      }
    });
  } catch (error) {
    next(error);
  }
};

// Approve/Reject answer
exports.approveAnswer = async (req, res, next) => {
  try {
    const { approvalStatus } = req.body;

    if (!['approved', 'rejected'].includes(approvalStatus)) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Invalid approval status'
        }
      });
    }

    const answer = await Answer.findByIdAndUpdate(
      req.params.id,
      { approvalStatus },
      { new: true }
    ).populate('questionId', 'title');

    if (!answer) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Answer not found'
        }
      });
    }

    // Update reputation (+15 for approved answer)
    if (approvalStatus === 'approved') {
      await User.findByIdAndUpdate(answer.authorId, { $inc: { reputation: 15 } });
    }

    // Send notification to author
    const contentTitle = answer.questionId ? answer.questionId.title : 'your question';
    notifyContentApproval(
      answer.authorId, 
      'answer', 
      approvalStatus, 
      contentTitle, 
      answer._id
    ).catch(err => console.error('Notification failed:', err));

    res.status(200).json({
      success: true,
      data: {
        answerId: answer._id,
        approvalStatus: answer.approvalStatus
      }
    });
  } catch (error) {
    next(error);
  }
};

// Delete question
exports.deleteQuestion = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const questionId = req.params.id;

    const question = await Question.findById(questionId).session(session);
    if (!question) {
      await session.abortTransaction();
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Content not found'
        }
      });
    }

    // Get all answers
    const answers = await Answer.find({ questionId }).session(session);
    const answerIds = answers.map(a => a._id);

    // Delete comments
    await Comment.deleteMany({ answerId: { $in: answerIds } }).session(session);

    // Delete likes
    await Like.deleteMany({ answerId: { $in: answerIds } }).session(session);

    // Delete answers
    await Answer.deleteMany({ questionId }).session(session);

    // Delete question
    await Question.findByIdAndDelete(questionId).session(session);

    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: 'Content deleted successfully'
    });
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

// Delete answer
exports.deleteAnswer = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const answerId = req.params.id;

    const answer = await Answer.findById(answerId).session(session);
    if (!answer) {
      await session.abortTransaction();
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Content not found'
        }
      });
    }

    // Delete comments
    await Comment.deleteMany({ answerId }).session(session);

    // Delete likes
    await Like.deleteMany({ answerId }).session(session);

    // Delete answer
    await Answer.findByIdAndDelete(answerId).session(session);

    await session.commitTransaction();

    res.status(200).json({
      success: true,
      message: 'Content deleted successfully'
    });
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

// Resolve/Reopen question
exports.resolveQuestion = async (req, res, next) => {
  try {
    const { isResolved } = req.body;

    const question = await Question.findByIdAndUpdate(
      req.params.id,
      { isResolved },
      { new: true }
    );

    if (!question) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Question not found'
        }
      });
    }

    res.status(200).json({
      success: true,
      data: {
        questionId: question._id,
        isResolved: question.isResolved
      }
    });
  } catch (error) {
    next(error);
  }
};
