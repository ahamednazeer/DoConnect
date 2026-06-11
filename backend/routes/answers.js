const express = require('express');
const router = express.Router();
const answerController = require('../controllers/answerController');
const { authenticate } = require('../middleware/auth');

router.post('/', authenticate, answerController.createAnswer);
router.put('/:id', authenticate, answerController.editAnswer);
router.delete('/:id', authenticate, answerController.deleteAnswer);
router.post('/:id/like', authenticate, answerController.likeAnswer);
router.delete('/:id/like', authenticate, answerController.unlikeAnswer);
router.get('/:id/comments', answerController.getComments);
router.post('/:id/comments', authenticate, answerController.addComment);

module.exports = router;
