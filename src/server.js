const app = require('./app');
const connectDB = require('./config/db');
const config = require('./config/env');
const seedDefaultUsers = require('./seed');
const logger = require('./utils/logger');

let server = null;

// main function to boot everything
async function startServer() {
  try {
    // connect to mongo first
    await connectDB(config.mongoUri);
    
    // seed some default users if db is empty
    await seedDefaultUsers();

    // start listening
    let port = config.port;
    server = app.listen(port, function() {
      logger.info('Server started', { port: port, env: process.env.NODE_ENV || 'development' });
    });
    
    // handle server errors
    server.on('error', function(err) {
      logger.error('Server error', { error: err.message });
      process.exit(1);
    });
    
  } catch (err) {
    logger.error('Failed to start server', { error: err.message });
    process.exit(1);
  }
}

// graceful shutdown handler
async function gracefulShutdown(signal) {
  logger.info('Received shutdown signal', { signal: signal });
  
  if (server) {
    server.close(async function() {
      logger.info('HTTP server closed');
      
      try {
        let { disconnectDB } = require('./config/db');
        await disconnectDB();
      } catch (err) {
        logger.error('Error during DB disconnect', { error: err.message });
      }
      
      process.exit(0);
    });
    
    // force close after 10 seconds
    setTimeout(function() {
      logger.error('Forcing shutdown after timeout');
      process.exit(1);
    }, 10000);
  } else {
    process.exit(0);
  }
}

// register shutdown handlers
process.on('SIGTERM', function() { gracefulShutdown('SIGTERM'); });
process.on('SIGINT', function() { gracefulShutdown('SIGINT'); });

// handle uncaught errors
process.on('uncaughtException', function(err) {
  logger.error('Uncaught exception', { error: err.message, stack: err.stack });
  process.exit(1);
});

process.on('unhandledRejection', function(reason, promise) {
  logger.error('Unhandled rejection', { reason: reason });
});

startServer();
