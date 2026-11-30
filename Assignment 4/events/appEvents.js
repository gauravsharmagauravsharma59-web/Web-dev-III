const EventEmitter = require('events');

/**
 * Custom EventEmitter for the Secure Connect & Communication Platform.
 * Decouples core business operations from background tasks, audit logging,
 * real-time broadcasts, and security alerts.
 */
class PlatformEventEmitter extends EventEmitter {}

const appEvents = new PlatformEventEmitter();

// Increase max listeners if multiple modules hook into platform events
appEvents.setMaxListeners(20);

module.exports = appEvents;
