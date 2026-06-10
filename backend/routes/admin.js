const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, requireAdmin } = require('../middleware/auth');

// All routes require admin
router.use(authenticate, requireAdmin);

router.get('/users', adminController.getUsers);
router.patch('/users/:id', adminController.updateUser);
router.get('/approval-queue', adminController.getApprovalQueue);
router.patch('/questions/:id/approval', adminController.approveQuestion);
router.patch('/answers/:id/approval', adminController.approveAnswer);
router.delete('/questions/:id', adminController.deleteQuestion);
router.delete('/answers/:id', adminController.deleteAnswer);
router.patch('/questions/:id/resolve', adminController.resolveQuestion);

module.exports = router;
