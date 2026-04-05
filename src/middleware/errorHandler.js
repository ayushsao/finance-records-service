// handles 404
function notFoundHandler(req, res) {
  res.status(404).json({ message: 'Route not found: ' + req.method + ' ' + req.originalUrl });
}

// global error handler
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  
  const status = err.statusCode || 500;
  res.status(status).json({ message: err.message || 'Internal server error' });
}

module.exports = { notFoundHandler, errorHandler };
