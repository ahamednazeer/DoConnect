const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const questionVoteController = require('../controllers/questionVoteController');

// Vote on a question
router.post('/:questionId', authenticate, questionVoteController.voteQuestion);

// Get user's vote on a question
router.get('/:questionId/user', authenticate, questionVoteController.getUserVote);

// Get vote statistics for a question
router.get('/:questionId/stats', questionVoteController.getVoteStats);

module.exports = router;
