const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticate, requireAdmin } = require('../middleware/auth');

// User routes - require authentication
router.post('/', authenticate, reportController.createReport);

// Admin routes - require admin role
router.get('/', authenticate, requireAdmin, reportController.getReports);
router.get('/:id', authenticate, requireAdmin, reportController.getReportById);
router.patch('/:id', authenticate, requireAdmin, reportController.updateReportStatus);

module.exports = router;
