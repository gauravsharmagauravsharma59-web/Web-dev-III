const http = require('http');
const dotenv = require('dotenv');

// Load environment variables before initializing application
dotenv.config();

const app = require('./app');
const connectDB = require('./config/db');
const initSocketIO = require('./config/socket');
const initEventListeners = require('./events/eventListeners');

const PORT = process.env.PORT || 5000;

// Connect to MongoDB
connectDB();

// Create HTTP server wrapping Express application
const server = http.createServer(app);

// Initialize Socket.IO on the HTTP server
const io = initSocketIO(server);

// Wire EventEmitter listeners and pass the Socket.IO instance for real-time bridging
initEventListeners(io);

// Start HTTP + WebSocket Server
server.listen(PORT, () => {
  console.log('================================================================');
  console.log(`🚀 Secure Connect & Communication Platform running on port ${PORT}`);
  console.log(`🌐 Base URL:            http://localhost:${PORT}`);
  console.log(`💻 Interactive Web UI:   http://localhost:${PORT}`);
  console.log(`🔐 Auth Endpoints:      http://localhost:${PORT}/api/auth`);
  console.log(`📝 Notes CRUD API:      http://localhost:${PORT}/api/notes`);
  console.log(`🛡️ Admin RBAC API:      http://localhost:${PORT}/api/admin`);
  console.log(`💬 Socket.IO Service:   ws://localhost:${PORT}`);
  console.log('================================================================');
});

// Handle graceful shutdown on process termination signals
const gracefulShutdown = (signal) => {
  console.log(`\n🛑 Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    console.log('✅ HTTP and WebSocket server closed.');
    process.exit(0);
  });

  // Force close after 5 seconds if connections hang
  setTimeout(() => {
    console.error('❌ Forcefully terminating server due to lingering connections.');
    process.exit(1);
  }, 5000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Catch unhandled Promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`💥 Unhandled Promise Rejection: ${err.message}`);
  server.close(() => process.exit(1));
});

// Catch uncaught exceptions
process.on('uncaughtException', (err) => {
  console.error(`💥 Uncaught Exception: ${err.message}`);
  process.exit(1);
});
