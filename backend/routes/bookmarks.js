const express = require('express');
const router = express.Router();
const bookmarkController = require('../controllers/bookmarkController');
const { authenticate } = require('../middleware/auth');

// All routes require authentication
router.use(authenticate);

// Get user's bookmarks
router.get('/', bookmarkController.getBookmarks);

// Check if question is bookmarked
router.get('/:questionId/check', bookmarkController.isBookmarked);

// Create bookmark
router.post('/', bookmarkController.createBookmark);

// Remove bookmark
router.delete('/:questionId', bookmarkController.removeBookmark);

module.exports = router;
