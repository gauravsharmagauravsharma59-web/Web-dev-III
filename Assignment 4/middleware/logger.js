/**
 * HTTP Request Logger Middleware
 */
const logger = (req, res, next) => {
  const startTime = Date.now();
  const timestamp = new Date().toISOString();

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;
    const statusColor =
      statusCode >= 500 ? '\x1b[31m' : // Red
      statusCode >= 400 ? '\x1b[33m' : // Yellow
      statusCode >= 300 ? '\x1b[36m' : // Cyan
      '\x1b[32m';                       // Green
    const resetColor = '\x1b[0m';

    console.log(
      `[${timestamp}] ${req.method} ${req.originalUrl} - ${statusColor}${statusCode}${resetColor} (${duration}ms) - ${req.ip || '127.0.0.1'}`
    );
  });

  next();
};

module.exports = logger;
