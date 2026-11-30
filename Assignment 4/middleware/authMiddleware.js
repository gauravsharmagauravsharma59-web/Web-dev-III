const jwt = require('jsonwebtoken');
const appEvents = require('../events/appEvents');

/**
 * Authentication Middleware:
 * Inspects incoming request headers for a Bearer JWT token,
 * verifies its signature and expiration, and attaches the payload to req.user.
 */
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'] || req.headers['Authorization'];

  // Check if Authorization header is present and starts with 'Bearer '
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    appEvents.emit('security:unauthorized_access', {
      path: req.originalUrl,
      ip: req.ip,
      reason: 'No authorization token provided'
    });

    return res.status(401).json({
      success: false,
      message: 'Access denied. No authorization token provided. Format: Bearer <token>'
    });
  }

  const token = authHeader.split(' ')[1];

  if (!token) {
    appEvents.emit('security:unauthorized_access', {
      path: req.originalUrl,
      ip: req.ip,
      reason: 'Malformed authorization header'
    });

    return res.status(401).json({
      success: false,
      message: 'Access denied. Token missing from authorization header.'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, username, email, role, iat, exp }
    next();
  } catch (error) {
    const isExpired = error.name === 'TokenExpiredError';
    const reason = isExpired ? 'Token has expired' : 'Invalid token signature';

    appEvents.emit('security:unauthorized_access', {
      path: req.originalUrl,
      ip: req.ip,
      reason
    });

    return res.status(401).json({
      success: false,
      message: `Authentication failed: ${reason}.`,
      error: error.message
    });
  }
};

module.exports = authenticateToken;
