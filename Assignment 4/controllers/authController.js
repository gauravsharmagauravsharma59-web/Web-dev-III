const jwt = require('jsonwebtoken');
const User = require('../models/User');
const appEvents = require('../events/appEvents');

/**
 * Helper to generate a signed JWT token
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRE || '24h'
    }
  );
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { username, email, password, role } = req.body;

    // Check if user already exists by email or username
    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase().trim() }, { username: username.trim() }]
    });

    if (existingUser) {
      const duplicateField = existingUser.email === email.toLowerCase().trim() ? 'email' : 'username';
      return res.status(409).json({
        success: false,
        message: `An account with this ${duplicateField} already exists.`
      });
    }

    // Create user (password is automatically hashed via pre-save hook in User model)
    const user = new User({
      username: username.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: role || 'user'
    });

    await user.save();

    // Generate token
    const token = generateToken(user);

    // Emit event
    appEvents.emit('user:registered', {
      user: { _id: user._id, username: user.username, email: user.email, role: user.role },
      ip: req.ip
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully.',
      data: {
        user: user.toJSON(),
        token
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate user & get token (Login)
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, username, password } = req.body;
    const identifier = (email || username || '').trim();

    // Find user by either email or username
    const user = await User.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { username: identifier }
      ]
    });

    if (!user) {
      appEvents.emit('security:login_failed', {
        identifier,
        ip: req.ip,
        reason: 'Account does not exist'
      });

      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. User not found or incorrect password.'
      });
    }

    // Verify password using bcrypt
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      appEvents.emit('security:login_failed', {
        identifier,
        ip: req.ip,
        reason: 'Incorrect password'
      });

      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. User not found or incorrect password.'
      });
    }

    // Generate JWT token
    const token = generateToken(user);

    // Emit successful login event
    appEvents.emit('user:login', {
      user: { _id: user._id, username: user.username, email: user.email, role: user.role },
      ip: req.ip
    });

    res.status(200).json({
      success: true,
      message: 'Authentication successful. Login complete.',
      data: {
        user: user.toJSON(),
        token
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get currently logged-in user profile
 * @route   GET /api/auth/profile
 * @access  Private (JWT Protected)
 */
const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        user: user.toJSON()
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getProfile
};
