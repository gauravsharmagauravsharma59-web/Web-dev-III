const User = require('../models/User');
const Note = require('../models/Note');
const AuditLog = require('../models/AuditLog');

/**
 * @desc    Get all users (Admin only)
 * @route   GET /api/admin/users
 * @access  Private (Admin Role)
 */
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: users.length,
      data: { users }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get platform stats and health metrics (Admin only)
 * @route   GET /api/admin/stats
 * @access  Private (Admin Role)
 */
const getSystemStats = async (req, res, next) => {
  try {
    const [totalUsers, totalNotes, totalAuditLogs, roleBreakdown] = await Promise.all([
      User.countDocuments(),
      Note.countDocuments(),
      AuditLog.countDocuments(),
      User.aggregate([
        { $group: { _id: '$role', count: { $sum: 1 } } }
      ])
    ]);

    const uptimeSeconds = Math.floor(process.uptime());
    const memoryUsage = process.memoryUsage();

    res.status(200).json({
      success: true,
      data: {
        counts: {
          users: totalUsers,
          notes: totalNotes,
          auditLogs: totalAuditLogs
        },
        roles: roleBreakdown.map((r) => ({ role: r._id, count: r.count })),
        system: {
          uptimeSeconds,
          nodeVersion: process.version,
          memoryMb: Math.round(memoryUsage.heapUsed / 1024 / 1024)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get security & activity audit logs (Admin only)
 * @route   GET /api/admin/audit-logs
 * @access  Private (Admin Role)
 */
const getAuditLogs = async (req, res, next) => {
  try {
    const { limit = 50, eventType } = req.query;
    const filter = {};
    if (eventType) {
      filter.eventType = eventType;
    }

    const logs = await AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      count: logs.length,
      data: { logs }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a user account and associated notes (Admin only)
 * @route   DELETE /api/admin/users/:id
 * @access  Private (Admin Role)
 */
const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: `User not found with ID: ${req.params.id}`
      });
    }

    // Prevent admin from deleting themselves accidentally
    if (user._id.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own admin account.'
      });
    }

    // Delete user's notes and the user record
    await Note.deleteMany({ user: user._id });
    await User.findByIdAndDelete(user._id);

    res.status(200).json({
      success: true,
      message: `User ${user.username} and all their notes have been successfully removed.`,
      data: { userId: user._id }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsers,
  getSystemStats,
  getAuditLogs,
  deleteUser
};
