const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { upload, processImage, processAvatar } = require('../middleware/upload');
// const { uploadLimiter } = require('../middleware/rateLimiter');
const uploadController = require('../controllers/uploadController');

// Upload general image (rate limiting temporarily disabled)
router.post('/image', authenticate, upload.single('image'), processImage, uploadController.uploadImage);

// Upload user avatar (rate limiting temporarily disabled)
router.post('/avatar', authenticate, upload.single('avatar'), processAvatar, uploadController.uploadAvatar);

// Delete image
router.delete('/image/:filename', authenticate, uploadController.deleteImage);

module.exports = router;
