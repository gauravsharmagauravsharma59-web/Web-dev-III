const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authenticateToken = require('../middleware/authMiddleware');
const { validateRegister, validateLogin } = require('../middleware/validation');

// Public authentication routes
router.post('/register', validateRegister, authController.register);
router.post('/login', validateLogin, authController.login);

// Protected authentication route
router.get('/profile', authenticateToken, authController.getProfile);

module.exports = router;
