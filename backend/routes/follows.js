const express = require('express');
const router = express.Router();
const followController = require('../controllers/followController');
const { authenticate } = require('../middleware/auth');

// All routes require authentication
router.use(authenticate);

// Get follow statistics - current user
router.get('/stats', followController.getFollowStats);

// Get follow statistics - specific user
router.get('/stats/:userId', followController.getFollowStats);

// Get users that current user is following
router.get('/following', followController.getFollowing);

// Get users that specific user is following
router.get('/following/:userId', followController.getFollowing);

// Get current user's followers
router.get('/followers', followController.getFollowers);

// Get specific user's followers
router.get('/followers/:userId', followController.getFollowers);

// Check if following a user
router.get('/:userId/check', followController.isFollowing);

// Follow a user
router.post('/:userId', followController.followUser);

// Unfollow a user
router.delete('/:userId', followController.unfollowUser);

module.exports = router;
