/**
 * Authentication Middleware
 * Verifies JWT tokens and attaches user info to requests
 */

import { verifyToken } from '../config/jwt.js';
import logger from '../utils/logger.js';

/**
 * Middleware to authenticate requests using JWT
 * Extracts token from Authorization header and verifies it
 */
export const authenticateToken = async (req, res, next) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      });
    }

    // Verify token
    const decoded = verifyToken(token);

    // Attach user info to request
    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      tenantId: decoded.tenantId
    };

    logger.info(`Authenticated user: ${req.user.userId} (${req.user.role})`);
    next();
  } catch (error) {
    logger.error('Authentication error:', error.message);

    if (error.message === 'Token has expired') {
      return res.status(403).json({
        success: false,
        message: 'Token has expired',
        code: 'TOKEN_EXPIRED'
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
      code: 'INVALID_TOKEN'
    });
  }
};

/**
 * Optional authentication - doesn't fail if token is missing
 * Useful for public endpoints that can be enhanced with user context
 */
export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = verifyToken(token);
      req.user = {
        userId: decoded.userId,
        email: decoded.email,
        role: decoded.role,
        tenantId: decoded.tenantId
      };
    }

    next();
  } catch (error) {
    // Don't fail - just continue without user context
    logger.warn('Optional auth failed:', error.message);
    next();
  }
};

/**
 * Middleware to verify user owns a resource
 * Checks if req.user.userId matches the resource's userId
 */
export const verifyOwnership = (resourceUserIdGetter) => {
  return (req, res, next) => {
    try {
      const resourceUserId = resourceUserIdGetter(req);
      
      if (!resourceUserId) {
        return res.status(400).json({
          success: false,
          message: 'Resource user ID not found'
        });
      }

      if (req.user.userId !== resourceUserId.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Access denied: You do not own this resource'
        });
      }

      next();
    } catch (error) {
      logger.error('Ownership verification error:', error);
      return res.status(500).json({
        success: false,
        message: 'Ownership verification failed'
      });
    }
  };
};

export default authenticateToken;
