/*
 * Simple Logger Utility
 * Provides structured logging for the application.
 * In production, you'd use winston, pino, or similar library.
 */

let logLevels = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3
};

let currentLevel = process.env.LOG_LEVEL || 'info';

// disable logging in test environment
let isTestEnv = process.env.NODE_ENV === 'test';

function shouldLog(level) {
  if (isTestEnv) return false;
  return logLevels[level] <= logLevels[currentLevel];
}

function formatMessage(level, message, meta) {
  let timestamp = new Date().toISOString();
  let metaStr = meta ? ' ' + JSON.stringify(meta) : '';
  return '[' + timestamp + '] ' + level.toUpperCase() + ': ' + message + metaStr;
}

function error(message, meta) {
  if (shouldLog('error')) {
    console.error(formatMessage('error', message, meta));
  }
}

function warn(message, meta) {
  if (shouldLog('warn')) {
    console.warn(formatMessage('warn', message, meta));
  }
}

function info(message, meta) {
  if (shouldLog('info')) {
    console.log(formatMessage('info', message, meta));
  }
}

function debug(message, meta) {
  if (shouldLog('debug')) {
    console.log(formatMessage('debug', message, meta));
  }
}

module.exports = {
  error,
  warn,
  info,
  debug
};
