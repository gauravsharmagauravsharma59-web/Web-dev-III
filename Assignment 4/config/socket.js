const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const appEvents = require('../events/appEvents');

/**
 * Configure and initialize Socket.IO with JWT Authentication
 *
 * @param {import('http').Server} httpServer
 * @returns {import('socket.io').Server}
 */
const initSocketIO = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    }
  });

  // Socket.IO Handshake Authentication Middleware using JWT
  io.use((socket, next) => {
    // Look for token in auth payload, handshake query, or authorization header
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.query?.token ||
      (socket.handshake.headers['authorization'] &&
        socket.handshake.headers['authorization'].replace(/^Bearer\s+/, ''));

    if (!token) {
      console.warn(`[Socket.IO Auth] 🚫 Connection rejected: Missing token from ${socket.handshake.address}`);
      return next(new Error('Authentication error: Missing JWT token.'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = decoded; // Attach user payload ({ id, username, email, role })
      next();
    } catch (err) {
      console.warn(`[Socket.IO Auth] 🚫 Connection rejected: Invalid or expired token (${err.message})`);
      return next(new Error(`Authentication error: ${err.message}`));
    }
  });

  // Track online sockets per room
  const activeRooms = new Map();

  io.on('connection', (socket) => {
    const { username, role, id } = socket.user;
    console.log(`[Socket.IO] 🔌 Client connected: ${username} (Role: ${role}, Socket ID: ${socket.id})`);

    // Join user's personal channel for multi-device sync or targeted notifications
    socket.join(`user_${id}`);

    // Automatically join the general room
    const defaultRoom = 'general';
    socket.join(defaultRoom);
    console.log(`[Socket.IO] 📥 ${username} automatically joined #${defaultRoom}`);

    // Notify others in default room
    socket.to(defaultRoom).emit('room_notification', {
      type: 'user_joined',
      room: defaultRoom,
      username,
      message: `${username} joined #${defaultRoom}`,
      timestamp: new Date().toISOString()
    });

    // Handle joining a specific room
    socket.on('join_room', ({ room }) => {
      const targetRoom = room ? String(room).trim().toLowerCase() : 'general';
      socket.join(targetRoom);
      console.log(`[Socket.IO] 📥 ${username} joined room: #${targetRoom}`);

      socket.to(targetRoom).emit('room_notification', {
        type: 'user_joined',
        room: targetRoom,
        username,
        message: `${username} joined #${targetRoom}`,
        timestamp: new Date().toISOString()
      });

      // Acknowledge to sender
      socket.emit('joined_room_ack', {
        room: targetRoom,
        message: `Successfully joined #${targetRoom}`
      });
    });

    // Handle leaving a room
    socket.on('leave_room', ({ room }) => {
      const targetRoom = room ? String(room).trim().toLowerCase() : 'general';
      socket.leave(targetRoom);
      console.log(`[Socket.IO] 📤 ${username} left room: #${targetRoom}`);

      socket.to(targetRoom).emit('room_notification', {
        type: 'user_left',
        room: targetRoom,
        username,
        message: `${username} left #${targetRoom}`,
        timestamp: new Date().toISOString()
      });
    });

    // Handle incoming chat messages
    socket.on('send_message', ({ room, message }) => {
      if (!message || typeof message !== 'string' || !message.trim()) {
        return socket.emit('error', { message: 'Message content cannot be empty.' });
      }

      const targetRoom = room ? String(room).trim().toLowerCase() : 'general';
      const cleanMessage = message.trim();

      const messagePayload = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        room: targetRoom,
        sender: username,
        senderId: id,
        role,
        message: cleanMessage,
        timestamp: new Date().toISOString()
      };

      // Server console log (Matching Fig 3 requirement)
      console.log(`[Chat Activity] 💬 [#${targetRoom}] ${username} (${role}): "${cleanMessage}"`);

      // Broadcast to all clients in the room (including sender)
      io.to(targetRoom).emit('receive_message', messagePayload);

      // Emit event-driven hook
      appEvents.emit('chat:broadcast', {
        room: targetRoom,
        sender: username,
        message: cleanMessage
      });
    });

    // Handle typing indicator
    socket.on('typing', ({ room, isTyping }) => {
      const targetRoom = room ? String(room).trim().toLowerCase() : 'general';
      socket.to(targetRoom).emit('user_typing', {
        room: targetRoom,
        username,
        isTyping: Boolean(isTyping)
      });
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log(`[Socket.IO] ❌ Client disconnected: ${username} (Socket ID: ${socket.id}) | Reason: ${reason}`);

      // Broadcast departure to default room
      socket.to(defaultRoom).emit('room_notification', {
        type: 'user_left',
        room: defaultRoom,
        username,
        message: `${username} disconnected`,
        timestamp: new Date().toISOString()
      });
    });
  });

  return io;
};

module.exports = initSocketIO;
