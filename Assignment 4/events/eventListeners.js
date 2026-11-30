const appEvents = require('./appEvents');
const AuditLog = require('../models/AuditLog');

/**
 * Initializes all event listeners for the application.
 * Accepts the Socket.IO instance to bridge backend events to real-time clients.
 *
 * @param {import('socket.io').Server} [io]
 */
const initEventListeners = (io) => {
  // 1. User Registration Event
  appEvents.on('user:registered', async ({ user, ip }) => {
    console.log(`[Event: user:registered] 👤 New user registered: ${user.username} (${user.email}) [Role: ${user.role}]`);
    try {
      await AuditLog.create({
        eventType: 'USER_REGISTERED',
        userId: user._id,
        username: user.username,
        action: `User account created with role '${user.role}'`,
        metadata: { email: user.email, role: user.role },
        ipAddress: ip || '127.0.0.1'
      });
    } catch (err) {
      console.error('[Event Error] Failed to write AuditLog for user:registered:', err.message);
    }
  });

  // 2. User Login Event
  appEvents.on('user:login', async ({ user, ip }) => {
    console.log(`[Event: user:login] 🔑 User authenticated successfully: ${user.username} (${user.role}) from IP: ${ip || '127.0.0.1'}`);
    try {
      await AuditLog.create({
        eventType: 'USER_LOGIN_SUCCESS',
        userId: user._id,
        username: user.username,
        action: `User logged in successfully`,
        metadata: { role: user.role },
        ipAddress: ip || '127.0.0.1'
      });
    } catch (err) {
      console.error('[Event Error] Failed to write AuditLog for user:login:', err.message);
    }
  });

  // 3. Security: Failed Login Event
  appEvents.on('security:login_failed', async ({ identifier, ip, reason }) => {
    console.warn(`[Security Alert: login_failed] ⚠️ Failed login attempt for '${identifier}' from IP: ${ip || '127.0.0.1'} | Reason: ${reason}`);
    try {
      await AuditLog.create({
        eventType: 'SECURITY_LOGIN_FAILED',
        username: identifier || 'unknown',
        action: `Failed authentication attempt: ${reason}`,
        metadata: { identifier, reason },
        ipAddress: ip || '127.0.0.1'
      });
    } catch (err) {
      console.error('[Event Error] Failed to write AuditLog for security:login_failed:', err.message);
    }
  });

  // 4. Security: Unauthorized Access Event (Blocked Route / Missing Token)
  appEvents.on('security:unauthorized_access', async ({ path, ip, reason, user }) => {
    console.warn(`[Security Alert: unauthorized] 🚫 Blocked unauthorized access to ${path} from IP: ${ip || '127.0.0.1'} | Reason: ${reason}`);
    try {
      await AuditLog.create({
        eventType: 'SECURITY_UNAUTHORIZED_ACCESS',
        userId: user ? user.id : null,
        username: user ? user.username : 'anonymous',
        action: `Blocked access to ${path}: ${reason}`,
        metadata: { path, reason },
        ipAddress: ip || '127.0.0.1'
      });
    } catch (err) {
      console.error('[Event Error] Failed to write AuditLog for security:unauthorized_access:', err.message);
    }
  });

  // 5. Note Created Event
  appEvents.on('note:created', async ({ note, user }) => {
    console.log(`[Event: note:created] 📝 Note "${note.title}" created by user ${user.username} (${user.id})`);
    try {
      await AuditLog.create({
        eventType: 'NOTE_CREATED',
        userId: user.id,
        username: user.username,
        action: `Created note '${note.title}'`,
        metadata: { noteId: note._id, tags: note.tags },
        ipAddress: '127.0.0.1'
      });

      // Broadcast real-time note update to the user's personal socket room if io exists
      if (io) {
        io.to(`user_${user.id}`).emit('note_sync', {
          action: 'created',
          note
        });
      }
    } catch (err) {
      console.error('[Event Error] Failed to process note:created:', err.message);
    }
  });

  // 6. Note Updated Event
  appEvents.on('note:updated', async ({ note, user }) => {
    console.log(`[Event: note:updated] ✏️ Note "${note.title}" (${note._id}) updated by user ${user.username}`);
    try {
      await AuditLog.create({
        eventType: 'NOTE_UPDATED',
        userId: user.id,
        username: user.username,
        action: `Updated note '${note.title}'`,
        metadata: { noteId: note._id },
        ipAddress: '127.0.0.1'
      });

      if (io) {
        io.to(`user_${user.id}`).emit('note_sync', {
          action: 'updated',
          note
        });
      }
    } catch (err) {
      console.error('[Event Error] Failed to process note:updated:', err.message);
    }
  });

  // 7. Note Deleted Event
  appEvents.on('note:deleted', async ({ noteId, title, user }) => {
    console.log(`[Event: note:deleted] 🗑️ Note "${title}" (${noteId}) deleted by user ${user.username}`);
    try {
      await AuditLog.create({
        eventType: 'NOTE_DELETED',
        userId: user.id,
        username: user.username,
        action: `Deleted note '${title}' (${noteId})`,
        metadata: { noteId },
        ipAddress: '127.0.0.1'
      });

      if (io) {
        io.to(`user_${user.id}`).emit('note_sync', {
          action: 'deleted',
          noteId
        });
      }
    } catch (err) {
      console.error('[Event Error] Failed to process note:deleted:', err.message);
    }
  });

  // 8. Real-Time Chat Broadcast Event
  appEvents.on('chat:broadcast', ({ room, sender, message }) => {
    console.log(`[Event: chat:broadcast] 💬 [Room: ${room}] ${sender}: "${message}"`);
  });
};

module.exports = initEventListeners;
