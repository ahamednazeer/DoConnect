const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { authenticate } = require('../middleware/auth');

router.get('/conversations', authenticate, chatController.getConversations);
router.get('/messages/:userId', authenticate, chatController.getMessages);

// Chat request routes
router.post('/requests', authenticate, chatController.sendChatRequest);
router.get('/requests', authenticate, chatController.getChatRequests);
router.post('/requests/:requestId/respond', authenticate, chatController.respondToChatRequest);
router.get('/status/:partnerId', authenticate, chatController.checkChatStatus);

module.exports = router;
