const appEvents = require('../events/appEvents');

/**
 * Role-Based Access Control (RBAC) Middleware.
 * Enforces role authorization on sensitive endpoints.
 *
 * @param  {...string} allowedRoles Roles allowed to access the route (e.g. 'admin')
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required before checking role authorization.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      appEvents.emit('security:unauthorized_access', {
        path: req.originalUrl,
        ip: req.ip,
        reason: `User role '${req.user.role}' not permitted. Required: [${allowedRoles.join(', ')}]`,
        user: req.user
      });

      return res.status(403).json({
        success: false,
        message: `Forbidden: Access denied. Required role: [${allowedRoles.join(', ')}]. Your current role is: '${req.user.role}'.`
      });
    }

    next();
  };
};

module.exports = authorizeRoles;
