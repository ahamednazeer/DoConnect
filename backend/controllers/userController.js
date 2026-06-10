const User = require('../models/User');
const Question = require('../models/Question');
const Answer = require('../models/Answer');
const Follow = require('../models/Follow');
const Bookmark = require('../models/Bookmark');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const { sendPasswordResetEmail, sendVerificationEmail } = require('../services/emailService');

// Get user profile
exports.getUserProfile = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.user.userId;

    const user = await User.findById(userId)
      .select('-passwordHash -verificationToken -resetPasswordToken -resetPasswordExpires')
      .lean();

    if (!user || !user.isActive) {
      return res.status(404).json({ 
        error: {
          code: 404,
          message: 'User not found'
        }
      });
    }

    // Get statistics
    const questionCount = await Question.countDocuments({ 
      authorId: userId, 
      approvalStatus: 'approved' 
    });
    const answerCount = await Answer.countDocuments({ 
      authorId: userId, 
      approvalStatus: 'approved' 
    });
    const followersCount = await Follow.countDocuments({ followingId: userId });
    const followingCount = await Follow.countDocuments({ followerId: userId });

    // Check if current user is following this user
    let isFollowing = false;
    if (req.user.userId && req.user.userId !== userId) {
      isFollowing = !!(await Follow.findOne({ 
        followerId: req.user.userId, 
        followingId: userId 
      }));
    }

    res.json({
      success: true,
      data: {
        user: {
          userId: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
          reputation: user.reputation,
          bio: user.bio,
          avatar: user.avatar,
          emailVerified: user.emailVerified,
          createdAt: user.createdAt
        },
        stats: {
          questions: questionCount,
          answers: answerCount,
          followers: followersCount,
          following: followingCount,
          reputation: user.reputation
        },
        isFollowing
      }
    });
  } catch (error) {
    next(error);
  }
};

// Search users
exports.searchUsers = async (req, res, next) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length < 2) {
      return res.json({
        success: true,
        data: {
          users: []
        }
      });
    }

    const searchRegex = new RegExp(q, 'i');
    
    const users = await User.find({
      $or: [
        { username: searchRegex },
        { email: searchRegex }
      ],
      isActive: true,
      _id: { $ne: req.user.userId } // Exclude current user
    })
      .select('username email reputation')
      .limit(20)
      .lean();

    res.json({
      success: true,
      data: {
        users: users.map(u => ({
          userId: u._id,
          username: u.username,
          email: u.email,
          reputation: u.reputation
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

// Update user profile
exports.updateProfile = async (req, res, next) => {
  try {
    const { bio, avatar } = req.body;

    const updates = {};
    if (bio !== undefined) updates.bio = bio;
    if (avatar !== undefined) updates.avatar = avatar;

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      updates,
      { new: true, runValidators: true }
    ).select('-passwordHash -verificationToken -resetPasswordToken -resetPasswordExpires');

    res.json({ 
      success: true,
      data: {
        message: 'Profile updated successfully',
        user: {
          userId: user._id,
          username: user.username,
          email: user.email,
          bio: user.bio,
          avatar: user.avatar,
          reputation: user.reputation
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get user activity feed
exports.getUserActivity = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.user.userId;
    const { page = 1, limit = 20 } = req.query;

    // Get user's questions
    const questions = await Question.find({ 
      authorId: userId, 
      approvalStatus: 'approved' 
    })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .select('title content tags createdAt views acceptedAnswerId')
      .lean();

    // Get user's answers
    const answers = await Answer.find({ 
      authorId: userId, 
      approvalStatus: 'approved' 
    })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('questionId', 'title')
      .select('content questionId createdAt likeCount')
      .lean();

    // Combine and sort by date
    const activities = [
      ...questions.map(q => ({
        type: 'question',
        id: q._id,
        title: q.title,
        content: q.content,
        tags: q.tags,
        views: q.views,
        hasAcceptedAnswer: !!q.acceptedAnswerId,
        createdAt: q.createdAt
      })),
      ...answers.map(a => ({
        type: 'answer',
        id: a._id,
        questionId: a.questionId._id,
        questionTitle: a.questionId.title,
        content: a.content,
        likeCount: a.likeCount,
        createdAt: a.createdAt
      }))
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const totalQuestions = await Question.countDocuments({ 
      authorId: userId, 
      approvalStatus: 'approved' 
    });
    const totalAnswers = await Answer.countDocuments({ 
      authorId: userId, 
      approvalStatus: 'approved' 
    });

    res.json({
      success: true,
      data: {
        activities,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil((totalQuestions + totalAnswers) / limit),
          totalItems: totalQuestions + totalAnswers,
          itemsPerPage: limit
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

// Request password reset
exports.requestPasswordReset = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    
    // Always return success to prevent email enumeration
    if (!user) {
      return res.json({ 
        success: true,
        data: {
          message: 'If that email exists, a reset link has been sent'
        }
      });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');

    user.resetPasswordToken = resetTokenHash;
    user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await user.save();

    // Send email with reset link
    await sendPasswordResetEmail(user.email, resetToken)
      .catch(err => console.error('Failed to send reset email:', err));

    res.json({ 
      success: true,
      data: {
        message: 'If that email exists, a reset link has been sent'
      }
    });
  } catch (error) {
    next(error);
  }
};

// Reset password
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ 
        error: {
          code: 400,
          message: 'Token and new password are required'
        }
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ 
        error: {
          code: 400,
          message: 'Password must be at least 6 characters'
        }
      });
    }

    const resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: resetTokenHash,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ 
        error: {
          code: 400,
          message: 'Invalid or expired reset token'
        }
      });
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(newPassword, 10);

    user.passwordHash = passwordHash;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ 
      success: true,
      data: {
        message: 'Password reset successful. You can now log in with your new password.'
      }
    });
  } catch (error) {
    next(error);
  }
};

// Send verification email
exports.sendVerificationEmail = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({ 
        error: {
          code: 404,
          message: 'User not found'
        }
      });
    }

    if (user.emailVerified) {
      return res.status(400).json({ 
        error: {
          code: 400,
          message: 'Email already verified'
        }
      });
    }

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenHash = crypto.createHash('sha256').update(verificationToken).digest('hex');

    user.verificationToken = verificationTokenHash;
    await user.save();

    // Send verification email
    await sendVerificationEmail(user.email, verificationToken)
      .catch(err => console.error('Failed to send verification email:', err));

    res.json({ 
      success: true,
      data: {
        message: 'Verification email sent'
      }
    });
  } catch (error) {
    next(error);
  }
};

// Verify email
exports.verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ 
        error: {
          code: 400,
          message: 'Token is required'
        }
      });
    }

    const verificationTokenHash = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({ verificationToken: verificationTokenHash });

    if (!user) {
      return res.status(400).json({ 
        error: {
          code: 400,
          message: 'Invalid verification token'
        }
      });
    }

    user.emailVerified = true;
    user.verificationToken = undefined;
    await user.save();

    res.json({ 
      success: true,
      data: {
        message: 'Email verified successfully'
      }
    });
  } catch (error) {
    next(error);
  }
};

