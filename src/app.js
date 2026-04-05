const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const swaggerUi = require('swagger-ui-express');

// importing route files
const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const recordsRoutes = require('./routes/records.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const swaggerSpec = require('./config/swagger');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const { apiLimiter, authLimiter } = require('./middleware/rateLimiter');
const requestLogger = require('./middleware/requestLogger');
const { isConnected } = require('./config/db');

const app = express();

// security middlewares
app.use(helmet());
app.use(cors());

// compression for responses
app.use(compression());

// request logging with correlation ID
app.use(requestLogger);

// body parsing
app.use(express.json({ limit: '10kb' }));  // limit body size

// health check endpoint (no auth needed)
app.get('/health', function(req, res) {
  let dbStatus = isConnected() ? 'connected' : 'disconnected';
  let status = dbStatus === 'connected' ? 'healthy' : 'unhealthy';
  let statusCode = dbStatus === 'connected' ? 200 : 503;
  
  res.status(statusCode).json({
    status: status,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    database: dbStatus
  });
});

// basic info endpoint
app.get('/', function(req, res) {
  res.status(200).json({ status: 'ok', service: 'finance-backend-node' });
});

// OpenAPI/Swagger endpoints
app.get('/api-docs.json', function(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.status(200).send(swaggerSpec);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  explorer: true,
  customSiteTitle: 'Finance Records Service API Docs'
}));

// mount routes with rate limiting
app.use('/auth', authLimiter, authRoutes);
app.use('/users', apiLimiter, usersRoutes);
app.use('/records', apiLimiter, recordsRoutes);
app.use('/dashboard', apiLimiter, dashboardRoutes);

// error handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
