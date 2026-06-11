const Question = require('../models/Question');
const Answer = require('../models/Answer');
const Comment = require('../models/Comment');
const Like = require('../models/Like');
const User = require('../models/User');
const QuestionView = require('../models/QuestionView');
const { notifyNewQuestion } = require('../services/emailService');
const { notifyAcceptedAnswer } = require('../services/notificationService');

// Create question
exports.createQuestion = async (req, res, next) => {
  try {
    const { title, content, tags, images } = req.body;

    // Validate
    if (!title || !content || title.trim().length === 0 || content.trim().length === 0) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Title and content cannot be empty'
        }
      });
    }

    if (title.length > 200 || content.length > 10000) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Title or content exceeds maximum length'
        }
      });
    }

    const question = new Question({
      title: title.trim(),
      content: content.trim(),
      authorId: req.user.userId,
      tags: tags || [],
      images: images || [], // Add images field
      approvalStatus: 'pending'
    });

    await question.save();

    // Send email notification to admins
    const author = await User.findById(req.user.userId).select('username email');
    notifyNewQuestion(question, author).catch(err => console.error('Email notification failed:', err));

    res.status(201).json({
      success: true,
      data: {
        questionId: question._id,
        title: question.title,
        approvalStatus: question.approvalStatus,
        createdAt: question.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get all approved questions (or user's own questions if author=me)
exports.getQuestions = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, sortBy = 'createdAt', order = 'desc', author } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Build filter
    let filter = {};
    if (author === 'me' && req.user) {
      // Show user's own questions (including pending)
      filter.authorId = req.user.userId;
    } else {
      // Show only approved questions for public
      filter.approvalStatus = 'approved';
    }

    const questions = await Question.find(filter)
      .sort({ [sortBy]: order === 'desc' ? -1 : 1 })
      .limit(parseInt(limit))
      .skip(skip)
      .populate('authorId', 'username')
      .lean();

    // Get answer counts
    const questionsWithCounts = await Promise.all(
      questions.map(async (q) => {
        const answerCount = await Answer.countDocuments({
          questionId: q._id,
          approvalStatus: 'approved'
        });
        return {
          questionId: q._id,
          title: q.title,
          content: q.content,
          author: { username: q.authorId.username },
          tags: q.tags,
          images: q.images || [], // Add images field
          answerCount,
          isResolved: q.isResolved,
          approvalStatus: q.approvalStatus, // Include approval status
          views: q.views || 0,
          createdAt: q.createdAt
        };
      })
    );

    const total = await Question.countDocuments(filter);
    const totalPages = Math.ceil(total / parseInt(limit));

    res.status(200).json({
      success: true,
      data: {
        questions: questionsWithCounts,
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

// Search questions
exports.searchQuestions = async (req, res, next) => {
  try {
    const { q, limit = 20 } = req.query;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Search query cannot be empty'
        }
      });
    }

    if (q.length > 500) {
      return res.status(400).json({
        error: {
          code: 400,
          message: 'Search query too long'
        }
      });
    }

    const questions = await Question.find({
      approvalStatus: 'approved',
      $text: { $search: q }
    })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .populate('authorId', 'username')
      .lean();

    const questionsWithCounts = await Promise.all(
      questions.map(async (q) => {
        const answerCount = await Answer.countDocuments({
          questionId: q._id,
          approvalStatus: 'approved'
        });
        return {
          questionId: q._id,
          title: q.title,
          content: q.content,
          author: { username: q.authorId.username },
          tags: q.tags,
          images: q.images || [], // Add images field
          answerCount,
          isResolved: q.isResolved,
          createdAt: q.createdAt
        };
      })
    );

    res.status(200).json({
      success: true,
      data: {
        questions: questionsWithCounts,
        count: questionsWithCounts.length
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get question by ID
exports.getQuestion = async (req, res, next) => {
  try {
    const question = await Question.findById(req.params.id)
      .populate('authorId', 'username')
      .lean();

    if (!question) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Question not found'
        }
      });
    }

    // Track unique views: only authenticated users, not the owner
    const isOwner = req.user && req.user.userId === question.authorId._id.toString();
    if (req.user && !isOwner) {
      // Try to create a view record (will fail silently if user already viewed)
      QuestionView.create({
        questionId: question._id,
        userId: req.user.userId
      })
        .then(() => {
          // View record created successfully, increment question view count
          Question.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }).catch(() => {});
        })
        .catch((err) => {
          // Duplicate key error (E11000) means user already viewed - ignore it
          if (err.code !== 11000) {
            console.error('Error tracking view:', err);
          }
        });
    }

    // Get approved answers
    const answers = await Answer.find({
      questionId: question._id,
      approvalStatus: 'approved'
    })
      .sort({ createdAt: 1 })
      .populate('authorId', 'username')
      .lean();

    // Sort answers: accepted answer first
    if (question.acceptedAnswerId) {
      answers.sort((a, b) => {
        if (a._id.equals(question.acceptedAnswerId)) return -1;
        if (b._id.equals(question.acceptedAnswerId)) return 1;
        return 0;
      });
    }

    // Get like info for each answer
    const answersWithLikes = await Promise.all(
      answers.map(async (answer) => {
        const isLiked = req.user ? await Like.exists({
          answerId: answer._id,
          userId: req.user.userId
        }) : false;

        const commentCount = await Comment.countDocuments({ answerId: answer._id });

        return {
          answerId: answer._id,
          content: answer.content,
          author: {
            userId: answer.authorId._id,
            username: answer.authorId.username
          },
          likeCount: answer.likeCount,
          isLikedByCurrentUser: !!isLiked,
          commentCount,
          isAccepted: question.acceptedAnswerId && answer._id.equals(question.acceptedAnswerId),
          createdAt: answer.createdAt
        };
      })
    );

    res.status(200).json({
      success: true,
      data: {
        questionId: question._id,
        title: question.title,
        content: question.content,
        author: { 
          userId: question.authorId._id,
          username: question.authorId.username 
        },
        tags: question.tags,
        images: question.images || [], // Add images field
        isResolved: question.isResolved,
        views: question.views || 0,
        acceptedAnswerId: question.acceptedAnswerId,
        createdAt: question.createdAt,
        answers: answersWithLikes
      }
    });
  } catch (error) {
    next(error);
  }
};

// Accept answer (only question author can accept)
exports.acceptAnswer = async (req, res, next) => {
  try {
    const { questionId, answerId } = req.params;

    // Get question
    const question = await Question.findById(questionId);
    if (!question) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Question not found'
        }
      });
    }

    // Check if user is the question author
    if (question.authorId.toString() !== req.user.userId) {
      return res.status(403).json({
        error: {
          code: 403,
          message: 'Only question author can accept answers'
        }
      });
    }

    // Check if answer exists and belongs to this question
    const answer = await Answer.findOne({
      _id: answerId,
      questionId: questionId,
      approvalStatus: 'approved'
    });

    if (!answer) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Answer not found or not approved'
        }
      });
    }

    // Update question with accepted answer
    question.acceptedAnswerId = answerId;
    await question.save();

    // Send notification to answer author
    notifyAcceptedAnswer(answerId, answer.authorId, questionId).catch(err => 
      console.error('Notification failed:', err)
    );

    // Update reputation (+20 for accepted answer)
    await User.findByIdAndUpdate(answer.authorId, { $inc: { reputation: 20 } });

    res.status(200).json({
      success: true,
      data: {
        questionId: question._id,
        acceptedAnswerId: question.acceptedAnswerId
      }
    });
  } catch (error) {
    next(error);
  }
};

// Unaccept answer
exports.unacceptAnswer = async (req, res, next) => {
  try {
    const { questionId } = req.params;

    // Get question
    const question = await Question.findById(questionId);
    if (!question) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Question not found'
        }
      });
    }

    // Check if user is the question author
    if (question.authorId.toString() !== req.user.userId) {
      return res.status(403).json({
        error: {
          code: 403,
          message: 'Only question author can unaccept answers'
        }
      });
    }

    // Remove accepted answer
    const previousAnswerId = question.acceptedAnswerId;
    const previousAnswer = await Answer.findById(previousAnswerId);
    
    question.acceptedAnswerId = null;
    await question.save();

    // Decrease reputation (-20 for unaccepted answer)
    if (previousAnswer) {
      await User.findByIdAndUpdate(previousAnswer.authorId, { $inc: { reputation: -20 } });
    }

    res.status(200).json({
      success: true,
      data: {
        questionId: question._id,
        acceptedAnswerId: null
      }
    });
  } catch (error) {
    next(error);
  }
};

// Edit question (only author can edit within 5 minutes)
exports.editQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { title, content, tags, images } = req.body;

    const question = await Question.findById(id);
    if (!question) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Question not found'
        }
      });
    }

    // Check if user is the author
    if (question.authorId.toString() !== req.user.userId) {
      return res.status(403).json({
        error: {
          code: 403,
          message: 'Only question author can edit'
        }
      });
    }

    // Check if edit time window has passed (5 minutes)
    const minutesSinceCreation = (Date.now() - question.createdAt) / (1000 * 60);
    if (minutesSinceCreation > 5 && req.user.role !== 'Admin') {
      return res.status(403).json({
        error: {
          code: 403,
          message: 'Edit time limit exceeded (5 minutes)'
        }
      });
    }

    // Update fields
    if (title) question.title = title.trim();
    if (content) question.content = content.trim();
    if (tags) question.tags = tags;
    if (images !== undefined) question.images = images; // Add images field support
    question.editedAt = Date.now();

    await question.save();

    res.json({
      success: true,
      data: {
        questionId: question._id,
        title: question.title,
        content: question.content,
        tags: question.tags,
        images: question.images, // Include images in response
        editedAt: question.editedAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// Delete question (only author or admin)
exports.deleteQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;

    const question = await Question.findById(id);
    if (!question) {
      return res.status(404).json({
        error: {
          code: 404,
          message: 'Question not found'
        }
      });
    }

    // Check if user is the author or admin
    const isAuthor = question.authorId.toString() === req.user.userId;
    const isAdmin = req.user.role === 'admin';

    if (!isAuthor && !isAdmin) {
      return res.status(403).json({
        error: {
          code: 403,
          message: 'Only question author or admin can delete'
        }
      });
    }

    // Delete related data
    await Answer.deleteMany({ questionId: id });
    await QuestionView.deleteMany({ questionId: id });
    await Question.findByIdAndDelete(id);

    res.json({
      success: true,
      data: {
        message: 'Question deleted successfully'
      }
    });
  } catch (error) {
    next(error);
  }
};
