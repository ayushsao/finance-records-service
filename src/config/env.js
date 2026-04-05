const dotenv = require('dotenv');
dotenv.config();

module.exports = {
  port: parseInt(process.env.PORT) || 4000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/finance_dashboard',
  jwtSecret: process.env.JWT_SECRET || 'replace_with_a_long_random_secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h'
};
