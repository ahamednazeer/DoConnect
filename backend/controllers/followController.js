const Follow = require('../models/Follow');
const User = require('../models/User');
const { notifyNewFollower } = require('../services/notificationService');

// Follow a user
exports.followUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    // Cannot follow yourself
    if (userId === req.user.userId) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    // Check if user exists and is active
    const userToFollow = await User.findOne({ 
      _id: userId, 
      isActive: true 
    });

    if (!userToFollow) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if already following
    const existing = await Follow.findOne({ 
      followerId: req.user.userId, 
      followingId: userId 
    });

    if (existing) {
      return res.status(400).json({ message: 'Already following this user' });
    }

    const follow = new Follow({
      followerId: req.user.userId,
      followingId: userId
    });

    await follow.save();

    // Get follower info for notification
    const follower = await User.findById(req.user.userId).select('username');

    // Send notification
    await notifyNewFollower(userId, req.user.userId, follower.username);

    res.status(201).json({ 
      message: 'User followed successfully',
      follow 
    });
  } catch (error) {
    next(error);
  }
};

// Unfollow a user
exports.unfollowUser = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const result = await Follow.deleteOne({ 
      followerId: req.user.userId, 
      followingId: userId 
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Follow relationship not found' });
    }

    res.json({ message: 'User unfollowed successfully' });
  } catch (error) {
    next(error);
  }
};

// Get users that current user is following
exports.getFollowing = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const userId = req.params.userId || req.user.userId;

    const follows = await Follow.find({ followerId: userId })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('followingId', 'username email avatar reputation bio createdAt')
      .lean();

    const total = await Follow.countDocuments({ followerId: userId });

    res.json({
      following: follows.map(f => f.followingId),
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

// Get user's followers
exports.getFollowers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const userId = req.params.userId || req.user.userId;

    const follows = await Follow.find({ followingId: userId })
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .populate('followerId', 'username email avatar reputation bio createdAt')
      .lean();

    const total = await Follow.countDocuments({ followingId: userId });

    res.json({
      followers: follows.map(f => f.followerId),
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

// Check if current user is following another user
exports.isFollowing = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const follow = await Follow.findOne({ 
      followerId: req.user.userId, 
      followingId: userId 
    });

    res.json({ isFollowing: !!follow });
  } catch (error) {
    next(error);
  }
};

// Get follow statistics
exports.getFollowStats = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.user.userId;

    const followingCount = await Follow.countDocuments({ followerId: userId });
    const followersCount = await Follow.countDocuments({ followingId: userId });

    res.json({
      following: followingCount,
      followers: followersCount
    });
  } catch (error) {
    next(error);
  }
};

