/**
 * Security Middleware
 * Additional security layers for the application
 */

import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';
import { rateLimitConfig } from '../config/security.js';
import logger from '../utils/logger.js';
import { AuthorizationError } from './errorHandler.js';

/**
 * Apply security headers using Helmet
 */
export const applySecurityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"]
    }
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  },
  referrerPolicy: {
    policy: 'strict-origin-when-cross-origin'
  }
});

/**
 * Prevent NoSQL injection attacks
 */
export const preventNoSQLInjection = mongoSanitize({
  replaceWith: '_',
  onSanitize: ({ req, key }) => {
    logger.warn('NoSQL injection attempt detected', {
      ip: req.ip,
      key,
      url: req.originalUrl
    });
  }
});

/**
 * Prevent HTTP Parameter Pollution
 */
export const preventHPP = hpp({
  whitelist: ['sort', 'fields', 'page', 'limit', 'role', 'status']
});

/**
 * Global rate limiter
 */
export const globalRateLimiter = rateLimit({
  windowMs: rateLimitConfig.global.windowMs,
  max: rateLimitConfig.global.max,
  message: rateLimitConfig.global.message,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      url: req.originalUrl
    });
    res.status(429).json({
      success: false,
      message: rateLimitConfig.global.message,
      code: 'RATE_LIMIT_EXCEEDED'
    });
  }
});

/**
 * Auth endpoints rate limiter
 */
export const authRateLimiter = rateLimit({
  windowMs: rateLimitConfig.auth.windowMs,
  max: rateLimitConfig.auth.max,
  skipSuccessfulRequests: rateLimitConfig.auth.skipSuccessfulRequests,
  message: rateLimitConfig.auth.message,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Auth rate limit exceeded', {
      ip: req.ip,
      url: req.originalUrl,
      email: req.body?.email
    });
    res.status(429).json({
      success: false,
      message: rateLimitConfig.auth.message,
      code: 'AUTH_RATE_LIMIT_EXCEEDED'
    });
  }
});

/**
 * Admin endpoints rate limiter
 */
export const adminRateLimiter = rateLimit({
  windowMs: rateLimitConfig.admin.windowMs,
  max: rateLimitConfig.admin.max,
  message: rateLimitConfig.admin.message,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Admin rate limit exceeded', {
      ip: req.ip,
      url: req.originalUrl,
      userId: req.user?.userId
    });
    res.status(429).json({
      success: false,
      message: rateLimitConfig.admin.message,
      code: 'ADMIN_RATE_LIMIT_EXCEEDED'
    });
  }
});

/**
 * Upload endpoints rate limiter
 */
export const uploadRateLimiter = rateLimit({
  windowMs: rateLimitConfig.upload.windowMs,
  max: rateLimitConfig.upload.max,
  message: rateLimitConfig.upload.message,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Upload rate limit exceeded', {
      ip: req.ip,
      userId: req.user?.userId
    });
    res.status(429).json({
      success: false,
      message: rateLimitConfig.upload.message,
      code: 'UPLOAD_RATE_LIMIT_EXCEEDED'
    });
  }
});

/**
 * IP Whitelist Middleware for Admin Access
 */
export const ipWhitelist = (req, res, next) => {
  const allowedIPs = process.env.ALLOWED_ADMIN_IPS?.split(',') || [];
  
  // Skip in development if configured
  if (process.env.NODE_ENV === 'development' && process.env.IP_WHITELIST_BYPASS === 'true') {
    return next();
  }

  // If no whitelist configured, allow all
  if (allowedIPs.length === 0) {
    return next();
  }

  const clientIP = req.ip || req.connection.remoteAddress;

  if (!allowedIPs.includes(clientIP)) {
    logger.warn('IP whitelist violation', {
      ip: clientIP,
      url: req.originalUrl,
      userId: req.user?.userId
    });
    
    throw new AuthorizationError('Access denied from this IP address');
  }

  next();
};

/**
 * Request ID Middleware
 * Adds unique request ID for tracking
 */
export const requestId = (req, res, next) => {
  const requestId = req.headers['x-request-id'] || 
    `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  
  req.requestId = requestId;
  res.setHeader('X-Request-ID', requestId);
  
  next();
};

/**
 * Security Headers Middleware
 */
export const securityHeaders = (req, res, next) => {
  // Remove sensitive headers
  res.removeHeader('X-Powered-By');
  
  // Add security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  
  next();
};

/**
 * CORS Preflight Handler
 */
export const handleCORSPreflight = (req, res, next) => {
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }
  next();
};

/**
 * Input Sanitization Middleware
 */
export const sanitizeInput = (req, res, next) => {
  // Sanitize request body
  if (req.body) {
    Object.keys(req.body).forEach(key => {
      if (typeof req.body[key] === 'string') {
        // Remove null bytes
        req.body[key] = req.body[key].replace(/\0/g, '');
        // Trim whitespace
        req.body[key] = req.body[key].trim();
      }
    });
  }

  // Sanitize query parameters
  if (req.query) {
    Object.keys(req.query).forEach(key => {
      if (typeof req.query[key] === 'string') {
        req.query[key] = req.query[key].replace(/\0/g, '');
        req.query[key] = req.query[key].trim();
      }
    });
  }

  next();
};

/**
 * Suspicious Activity Detection
 */
export const detectSuspiciousActivity = (req, res, next) => {
  const suspiciousPatterns = [
    /(\.\.|\/etc\/passwd|\/bin\/sh)/i,  // Path traversal
    /(union|select|insert|update|delete|drop|create|alter)/i,  // SQL injection
    /(<script|javascript:|onerror=|onload=)/i,  // XSS
    /(\$ne|\$gt|\$lt|\$where)/i  // NoSQL injection
  ];

  const checkString = (str) => {
    return suspiciousPatterns.some(pattern => pattern.test(str));
  };

  // Check URL
  if (checkString(req.url)) {
    logger.warn('Suspicious activity detected in URL', {
      ip: req.ip,
      url: req.url
    });
  }

  // Check query parameters
  if (req.query) {
    Object.values(req.query).forEach(value => {
      if (typeof value === 'string' && checkString(value)) {
        logger.warn('Suspicious activity detected in query', {
          ip: req.ip,
          query: req.query
        });
      }
    });
  }

  // Check body
  if (req.body) {
    const bodyStr = JSON.stringify(req.body);
    if (checkString(bodyStr)) {
      logger.warn('Suspicious activity detected in body', {
        ip: req.ip,
        bodyKeys: Object.keys(req.body)
      });
    }
  }

  next();
};

/**
 * File Upload Security
 */
export const validateFileUpload = (allowedMimeTypes = []) => {
  return (req, res, next) => {
    if (!req.file && !req.files) {
      return next();
    }

    const files = req.files || [req.file];
    
    for (const file of files) {
      // Check MIME type
      if (allowedMimeTypes.length > 0 && !allowedMimeTypes.includes(file.mimetype)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid file type',
          code: 'INVALID_FILE_TYPE'
        });
      }

      // Check file extension
      const ext = file.originalname.split('.').pop().toLowerCase();
      const allowedExtensions = ['.mp4', '.mpeg', '.mov', '.avi', '.flv', '.webm', '.mkv'];
      
      if (!allowedExtensions.includes(`.${ext}`)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid file extension',
          code: 'INVALID_FILE_EXTENSION'
        });
      }

      // Log file upload
      logger.info('File upload', {
        userId: req.user?.userId,
        filename: file.originalname,
        size: file.size,
        mimetype: file.mimetype
      });
    }

    next();
  };
};

/**
 * Request Logger Middleware
 */
export const logRequest = (req, res, next) => {
  const startTime = Date.now();

  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    
    logger.info('Request completed', {
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      userId: req.user?.userId,
      requestId: req.requestId
    });
  });

  next();
};

export default {
  applySecurityHeaders,
  preventNoSQLInjection,
  preventHPP,
  globalRateLimiter,
  authRateLimiter,
  adminRateLimiter,
  uploadRateLimiter,
  ipWhitelist,
  requestId,
  securityHeaders,
  handleCORSPreflight,
  sanitizeInput,
  detectSuspiciousActivity,
  validateFileUpload,
  logRequest
};
