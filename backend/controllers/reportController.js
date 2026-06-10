const Report = require('../models/Report');
const Question = require('../models/Question');
const Answer = require('../models/Answer');
const Comment = require('../models/Comment');

// Create a report
exports.createReport = async (req, res, next) => {
  try {
    const { contentType, contentId, reason, description } = req.body;

    // Validate content exists
    let content;
    if (contentType === 'question') {
      content = await Question.findById(contentId);
    } else if (contentType === 'answer') {
      content = await Answer.findById(contentId);
    } else if (contentType === 'comment') {
      content = await Comment.findById(contentId);
    }

    if (!content) {
      return res.status(404).json({ message: 'Content not found' });
    }

    // Check if user already reported this content
    const existing = await Report.findOne({
      reporterId: req.user.userId,
      contentType,
      contentId
    });

    if (existing) {
      return res.status(400).json({ message: 'You have already reported this content' });
    }

    const report = new Report({
      reporterId: req.user.userId,
      contentType,
      contentId,
      reason,
      description
    });

    await report.save();

    res.status(201).json({ 
      message: 'Report submitted successfully. Our team will review it.',
      report 
    });
  } catch (error) {
    next(error);
  }
};

// Get all reports (Admin only)
exports.getReports = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, contentType } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (contentType) filter.contentType = contentType;

    const reports = await Report.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('reporterId', 'username email')
      .populate('reviewedBy', 'username')
      .lean();

    // Populate content details
    for (let report of reports) {
      if (report.contentType === 'question') {
        report.content = await Question.findById(report.contentId)
          .select('title content authorId')
          .populate('authorId', 'username')
          .lean();
      } else if (report.contentType === 'answer') {
        report.content = await Answer.findById(report.contentId)
          .select('content authorId questionId')
          .populate('authorId', 'username')
          .lean();
      } else if (report.contentType === 'comment') {
        report.content = await Comment.findById(report.contentId)
          .select('content authorId')
          .populate('authorId', 'username')
          .lean();
      }
    }

    const total = await Report.countDocuments(filter);

    const statusCounts = await Report.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    res.json({
      reports,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: limit
      },
      statusCounts: statusCounts.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {})
    });
  } catch (error) {
    next(error);
  }
};

// Update report status (Admin only)
exports.updateReportStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, action } = req.body; // action: 'delete_content', 'warn_user', 'dismiss'

    const report = await Report.findById(id);

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    report.status = status;
    report.reviewedBy = req.user.userId;
    report.reviewedAt = Date.now();

    // Handle actions
    if (action === 'delete_content') {
      if (report.contentType === 'question') {
        await Question.findByIdAndDelete(report.contentId);
      } else if (report.contentType === 'answer') {
        await Answer.findByIdAndDelete(report.contentId);
      } else if (report.contentType === 'comment') {
        await Comment.findByIdAndDelete(report.contentId);
      }
      report.status = 'resolved';
    }

    await report.save();

    res.json({ 
      message: 'Report updated successfully',
      report 
    });
  } catch (error) {
    next(error);
  }
};

// Get report by ID (Admin only)
exports.getReportById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const report = await Report.findById(id)
      .populate('reporterId', 'username email avatar')
      .populate('reviewedBy', 'username')
      .lean();

    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }

    // Populate content details
    if (report.contentType === 'question') {
      report.content = await Question.findById(report.contentId)
        .populate('authorId', 'username email avatar')
        .lean();
    } else if (report.contentType === 'answer') {
      report.content = await Answer.findById(report.contentId)
        .populate('authorId', 'username email avatar')
        .populate('questionId', 'title')
        .lean();
    } else if (report.contentType === 'comment') {
      report.content = await Comment.findById(report.contentId)
        .populate('authorId', 'username email avatar')
        .lean();
    }

    res.json(report);
  } catch (error) {
    next(error);
  }
};

