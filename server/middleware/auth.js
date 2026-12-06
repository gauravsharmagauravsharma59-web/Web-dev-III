const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError, asyncHandler } = require('./errorHandler');

function getJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV !== 'production') {
    return 'cartcraft_dev_fallback_secret';
  }
  throw new AppError('JWT_SECRET is not configured on the server.', 500);
}

/**
 * Verifies Bearer JWT token and attaches authenticated user to req.user.
 */
const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : null;

  if (!token) {
    throw new AppError('Authentication required. Please log in.', 401);
  }

  const decoded = jwt.verify(token, getJwtSecret());
  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    throw new AppError('User account no longer exists.', 401);
  }

  req.user = user;
  next();
});

/**
 * Restricts route access to specified user roles (e.g. 'admin').
 */
const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(
      new AppError(
        'Access denied. You do not have permission to perform this action.',
        403
      )
    );
  }
  next();
};

module.exports = { protect, authorize, getJwtSecret };
