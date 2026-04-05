/*
 * Request Logger Middleware
 * Logs all incoming requests with timing info.
 * Adds correlation ID for request tracing across services.
 */

let crypto = require('crypto');
let logger = require('../utils/logger');

function generateRequestId() {
  return crypto.randomBytes(8).toString('hex');
}

function requestLogger(req, res, next) {
  // skip logging in test environment
  if (process.env.NODE_ENV === 'test') {
    return next();
  }
  
  // generate unique request ID for tracing
  let requestId = req.headers['x-request-id'] || generateRequestId();
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);
  
  // record start time
  let startTime = Date.now();
  
  // log when response finishes
  res.on('finish', function() {
    let duration = Date.now() - startTime;
    let logData = {
      requestId: requestId,
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: duration + 'ms',
      ip: req.ip || req.connection.remoteAddress
    };
    
    // log level based on status code
    if (res.statusCode >= 500) {
      logger.error('Request failed', logData);
    } else if (res.statusCode >= 400) {
      logger.warn('Request error', logData);
    } else {
      logger.info('Request completed', logData);
    }
  });
  
  next();
}

module.exports = requestLogger;
