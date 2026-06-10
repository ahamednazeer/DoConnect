const express = require('express');
const router = express.Router();
const questionController = require('../controllers/questionController');
const { authenticate } = require('../middleware/auth');

// Middleware to optionally authenticate (doesn't fail if no token)
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(); // Continue without authentication
  }
  // If auth header exists, use the authenticate middleware
  return authenticate(req, res, next);
};

router.post('/', authenticate, questionController.createQuestion);
router.get('/', optionalAuth, questionController.getQuestions);
router.get('/search', questionController.searchQuestions);
router.get('/:id', questionController.getQuestion);
router.post('/:questionId/accept/:answerId', authenticate, questionController.acceptAnswer);
router.delete('/:questionId/accept', authenticate, questionController.unacceptAnswer);

module.exports = router;
