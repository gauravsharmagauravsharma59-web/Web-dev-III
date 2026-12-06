const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authenticateToken = require('../middleware/authMiddleware');
const authorizeRoles = require('../middleware/rbacMiddleware');

// All admin endpoints require a valid JWT AND the 'admin' role
router.use(authenticateToken);
router.use(authorizeRoles('admin'));

router.get('/users', adminController.getAllUsers);
router.get('/stats', adminController.getSystemStats);
router.get('/audit-logs', adminController.getAuditLogs);
router.delete('/users/:id', adminController.deleteUser);

module.exports = router;
