/*
 * Custom Error Classes
 * Provides structured error handling with proper HTTP status codes.
 * Makes error handling consistent across the application.
 */

class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    
    Error.captureStackTrace(this, this.constructor);
  }
}

class BadRequestError extends AppError {
  constructor(message) {
    super(message || 'Bad request', 400);
  }
}

class UnauthorizedError extends AppError {
  constructor(message) {
    super(message || 'Unauthorized', 401);
  }
}

class ForbiddenError extends AppError {
  constructor(message) {
    super(message || 'Forbidden', 403);
  }
}

class NotFoundError extends AppError {
  constructor(message) {
    super(message || 'Not found', 404);
  }
}

class ConflictError extends AppError {
  constructor(message) {
    super(message || 'Conflict', 409);
  }
}

class ValidationError extends AppError {
  constructor(message, errors) {
    super(message || 'Validation error', 422);
    this.errors = errors;
  }
}

module.exports = {
  AppError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ValidationError
};
