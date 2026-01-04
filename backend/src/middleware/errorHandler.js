/**
 * Error Handling Middleware
 * Centralized error handling for the application
 */

import logger from '../utils/logger.js';
import AuditLog from '../models/AuditLog.js';

/**
 * Custom API Error class
 */
export class APIError extends Error {
  constructor(message, statusCode = 500, code = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Specific Error Classes
 */
export class ValidationError extends APIError {
  constructor(message) {
    super(message, 400, 'VALIDATION_ERROR');
  }
}

export class AuthenticationError extends APIError {
  constructor(message = 'Authentication failed') {
    super(message, 401, 'AUTHENTICATION_ERROR');
  }
}

export class AuthorizationError extends APIError {
  constructor(message = 'Access denied') {
    super(message, 403, 'AUTHORIZATION_ERROR');
  }
}

export class NotFoundError extends APIError {
  constructor(message = 'Resource not found') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class ConflictError extends APIError {
  constructor(message = 'Resource already exists') {
    super(message, 409, 'CONFLICT');
  }
}

export class RateLimitError extends APIError {
  constructor(message = 'Too many requests') {
    super(message, 429, 'RATE_LIMIT_EXCEEDED');
  }
}

/**
 * Sanitize error for client response
 * Remove sensitive information from error messages
 */
const sanitizeError = (error) => {
  const sensitivePatterns = [
    /password/i,
    /token/i,
    /secret/i,
    /api[_-]?key/i,
    /authorization/i
  ];

  let message = error.message;
  sensitivePatterns.forEach(pattern => {
    if (pattern.test(message)) {
      message = 'An error occurred';
    }
  });

  return message;
};

/**
 * Log error to audit trail if critical
 */
const logCriticalError = async (err, req) => {
  const criticalErrors = [
    'AUTHENTICATION_ERROR',
    'AUTHORIZATION_ERROR',
    'VALIDATION_ERROR'
  ];

  if (criticalErrors.includes(err.code)) {
    try {
      await AuditLog.logAction({
        userId: req.user?.userId || null,
        action: 'error',
        status: 'failure',
        details: {
          errorCode: err.code,
          message: err.message,
          url: req.originalUrl,
          method: req.method
        },
        ipAddress: req.ip,
        userAgent: req.headers['user-agent']
      });
    } catch (logError) {
      logger.error('Failed to log critical error to audit trail:', logError);
    }
  }
};

/**
 * Error handler middleware
 * Catches all errors and returns appropriate JSON responses
 */
const errorHandler = async (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log critical errors to audit trail
  await logCriticalError(err, req);

  // Log error
  logger.error('Error occurred:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userId: req.user?.userId
  });

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = 'Resource not found';
    error = new APIError(message, 404, 'RESOURCE_NOT_FOUND');
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `${field} already exists`;
    error = new APIError(message, 400, 'DUPLICATE_ENTRY');
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(val => val.message);
    error = new APIError(messages.join(', '), 400, 'VALIDATION_ERROR');
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error = new APIError('Invalid token', 401, 'INVALID_TOKEN');
  }

  if (err.name === 'TokenExpiredError') {
    error = new APIError('Token expired', 403, 'TOKEN_EXPIRED');
  }

  // Multer file upload errors
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      error = new APIError('File too large', 400, 'FILE_TOO_LARGE');
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      error = new APIError('Unexpected file field', 400, 'UNEXPECTED_FILE');
    } else {
      error = new APIError(err.message, 400, 'UPLOAD_ERROR');
    }
  }

  // MongoDB connection errors
  if (err.name === 'MongoError' || err.name === 'MongoServerError') {
    error = new APIError('Database error', 503, 'DATABASE_ERROR');
  }

  // Default to 500 server error
  const statusCode = error.statusCode || 500;
  let message = error.message || 'Internal Server Error';
  const code = error.code || 'INTERNAL_ERROR';

  // Sanitize error message in production
  if (process.env.NODE_ENV === 'production') {
    message = sanitizeError(error);
  }

  // Send response
  res.status(statusCode).json({
    success: false,
    message: message,
    code: code,
    ...(process.env.NODE_ENV === 'development' && {
      stack: err.stack,
      error: err
    })
  });
};

/**
 * Not found handler
 */
export const notFound = (req, res, next) => {
  const error = new APIError(
    `Route ${req.originalUrl} not found`,
    404,
    'ROUTE_NOT_FOUND'
  );
  next(error);
};

/**
 * Async handler wrapper
 * Wraps async route handlers to catch errors
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export default errorHandler;
