const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');

// Public routes
router.post('/request-password-reset', userController.requestPasswordReset);
router.post('/reset-password', userController.resetPassword);
router.post('/verify-email', userController.verifyEmail);

// Protected routes
router.get('/search', authenticate, userController.searchUsers);
router.get('/profile', authenticate, userController.getUserProfile);
router.get('/profile/:userId', authenticate, userController.getUserProfile);
router.patch('/profile', authenticate, userController.updateProfile);
router.get('/activity', authenticate, userController.getUserActivity);
router.get('/activity/:userId', authenticate, userController.getUserActivity);
router.post('/send-verification', authenticate, userController.sendVerificationEmail);

module.exports = router;
