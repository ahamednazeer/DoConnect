const Bookmark = require('../models/Bookmark');
const Question = require('../models/Question');

// Create bookmark
exports.createBookmark = async (req, res, next) => {
  try {
    const { questionId } = req.body;

    // Check if question exists and is approved
    const question = await Question.findOne({ 
      _id: questionId,
      approvalStatus: 'approved'
    });

    if (!question) {
      return res.status(404).json({ message: 'Question not found or not approved' });
    }

    // Check if already bookmarked
    const existing = await Bookmark.findOne({ 
      userId: req.user.userId, 
      questionId 
    });

    if (existing) {
      return res.status(400).json({ message: 'Question already bookmarked' });
    }

    const bookmark = new Bookmark({
      userId: req.user.userId,
      questionId
    });

    await bookmark.save();

    res.status(201).json({ 
      message: 'Question bookmarked',
      bookmark 
    });
  } catch (error) {
    next(error);
  }
};

// Remove bookmark
exports.removeBookmark = async (req, res, next) => {
  try {
    const { questionId } = req.params;

    const result = await Bookmark.deleteOne({ 
      userId: req.user.userId, 
      questionId 
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Bookmark not found' });
    }

    res.json({ message: 'Bookmark removed' });
  } catch (error) {
    next(error);
  }
};

// Get user's bookmarks
exports.getBookmarks = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const bookmarks = await Bookmark.find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate({
        path: 'questionId',
        select: 'title content tags authorId createdAt views',
        populate: {
          path: 'authorId',
          select: 'username avatar reputation'
        }
      })
      .lean();

    // Filter out bookmarks where question was deleted
    const validBookmarks = bookmarks.filter(b => b.questionId);

    const total = await Bookmark.countDocuments({ userId: req.user.userId });

    res.json({
      bookmarks: validBookmarks,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: limit
      }
    });
  } catch (error) {
    next(error);
  }
};

// Check if question is bookmarked
exports.isBookmarked = async (req, res, next) => {
  try {
    const { questionId } = req.params;

    const bookmark = await Bookmark.findOne({ 
      userId: req.user.userId, 
      questionId 
    });

    res.json({ isBookmarked: !!bookmark });
  } catch (error) {
    next(error);
  }
};

