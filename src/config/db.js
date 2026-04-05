const mongoose = require('mongoose');
const logger = require('../utils/logger');

// mongo connection settings
let connectionOptions = {
  autoIndex: true,
  maxPoolSize: 10,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  family: 4
};

async function connectDB(mongoUri) {
  mongoose.connection.on('connected', function() {
    logger.info('MongoDB connected successfully');
  });
  
  mongoose.connection.on('error', function(err) {
    logger.error('MongoDB connection error', { error: err.message });
  });
  
  mongoose.connection.on('disconnected', function() {
    logger.warn('MongoDB disconnected');
  });
  
  await mongoose.connect(mongoUri, connectionOptions);
}

async function disconnectDB() {
  await mongoose.connection.close();
  logger.info('MongoDB connection closed');
}

function isConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = connectDB;
module.exports.disconnectDB = disconnectDB;
module.exports.isConnected = isConnected;
