/*
 * Simple Rate Limiter Middleware
 * Protects API from abuse by limiting requests per IP.
 * In production, use redis-based solution for distributed systems.
 */

let requestCounts = new Map();
let cleanupInterval = null;

// start cleanup interval (only in non-test environment)
function startCleanup() {
  if (cleanupInterval) return;
  if (process.env.NODE_ENV === 'test') return;
  
  cleanupInterval = setInterval(function() {
    let now = Date.now();
    for (let [key, data] of requestCounts) {
      if (now - data.windowStart > 60000) {
        requestCounts.delete(key);
      }
    }
  }, 60000);
  
  // allow process to exit even if interval is running
  if (cleanupInterval.unref) {
    cleanupInterval.unref();
  }
}

startCleanup();

function rateLimiter(maxRequests, windowMs) {
  return function(req, res, next) {
    let clientIp = req.ip || req.connection.remoteAddress || 'unknown';
    let now = Date.now();
    
    let clientData = requestCounts.get(clientIp);
    
    if (!clientData || now - clientData.windowStart > windowMs) {
      // start new window
      requestCounts.set(clientIp, {
        count: 1,
        windowStart: now
      });
      return next();
    }
    
    if (clientData.count >= maxRequests) {
      return res.status(429).json({
        message: 'Too many requests, please try again later'
      });
    }
    
    clientData.count++;
    next();
  };
}

// preset limiters
let authLimiter = rateLimiter(10, 60000);      // 10 requests per minute for auth
let apiLimiter = rateLimiter(100, 60000);      // 100 requests per minute for general API

module.exports = {
  rateLimiter,
  authLimiter,
  apiLimiter
};
