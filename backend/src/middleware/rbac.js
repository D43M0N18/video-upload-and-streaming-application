/**
 * Role-Based Access Control (RBAC) Middleware
 * Restricts access based on user roles with hierarchy support
 */

import logger from '../utils/logger.js';

// Define role hierarchy (higher number = more permissions)
const roleHierarchy = {
  viewer: 1,
  editor: 2,
  admin: 3
};

/**
 * Middleware factory to authorize users based on allowed roles
 * @param {Array<String>} allowedRoles - Array of allowed role names
 * @returns {Function} Express middleware function
 */
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    try {
      // Check if user is authenticated
      if (!req.user || !req.user.role) {
        logger.warn('Authorization attempted without authentication');
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const userRole = req.user.role;
      const userRoleLevel = roleHierarchy[userRole] || 0;

      // Check if user's role is in allowed roles or has higher hierarchy
      const hasPermission = allowedRoles.some(allowedRole => {
        const allowedRoleLevel = roleHierarchy[allowedRole] || 0;
        return userRoleLevel >= allowedRoleLevel;
      });

      if (!hasPermission) {
        logger.warn(`Access denied for user ${req.user.userId} (${userRole}) to route requiring ${allowedRoles.join(', ')}`);
        return res.status(403).json({
          success: false,
          message: 'Access denied: Insufficient permissions',
          requiredRoles: allowedRoles,
          userRole: userRole
        });
      }

      logger.info(`Access granted for user ${req.user.userId} (${userRole})`);
      next();
    } catch (error) {
      logger.error('Authorization error:', error);
      return res.status(500).json({
        success: false,
        message: 'Authorization check failed'
      });
    }
  };
};

/**
 * Middleware to check if user is admin
 */
export const isAdmin = authorize('admin');

/**
 * Middleware to check if user is editor or admin
 */
export const isEditor = authorize('editor', 'admin');

/**
 * Middleware to check if user is at least viewer (any authenticated user)
 */
export const isViewer = authorize('viewer', 'editor', 'admin');

/**
 * Middleware to enforce tenant isolation
 * Ensures users can only access resources within their tenant
 */
export const enforceTenantIsolation = (getTenantId) => {
  return (req, res, next) => {
    try {
      const resourceTenantId = getTenantId(req);
      
      if (!resourceTenantId) {
        return res.status(400).json({
          success: false,
          message: 'Resource tenant ID not found'
        });
      }

      // Admins can access any tenant, others restricted to their own
      if (req.user.role !== 'admin' && req.user.tenantId !== resourceTenantId) {
        logger.warn(`Tenant isolation violation: User ${req.user.userId} (tenant: ${req.user.tenantId}) attempted to access resource from tenant ${resourceTenantId}`);
        return res.status(403).json({
          success: false,
          message: 'Access denied: Cross-tenant access not permitted'
        });
      }

      next();
    } catch (error) {
      logger.error('Tenant isolation error:', error);
      return res.status(500).json({
        success: false,
        message: 'Tenant isolation check failed'
      });
    }
  };
};

/**
 * Permission-based authorization
 * More granular than role-based
 */
export const hasPermission = (permission) => {
  return (req, res, next) => {
    try {
      if (!req.user || !req.user.role) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const userRole = req.user.role;
      const permissions = rolePermissions[userRole] || [];

      if (!permissions.includes(permission)) {
        logger.warn(`Permission denied: User ${req.user.userId} (${userRole}) lacks permission ${permission}`);
        return res.status(403).json({
          success: false,
          message: `Access denied: Missing permission '${permission}'`,
          requiredPermission: permission,
          userRole: userRole
        });
      }

      next();
    } catch (error) {
      logger.error('Permission check error:', error);
      return res.status(500).json({
        success: false,
        message: 'Permission check failed'
      });
    }
  };
};

/**
 * Role permissions mapping
 */
const rolePermissions = {
  viewer: [
    'video:view',
    'video:stream',
    'profile:view',
    'profile:edit'
  ],
  editor: [
    'video:view',
    'video:stream',
    'video:upload',
    'video:edit',
    'video:delete',
    'profile:view',
    'profile:edit'
  ],
  admin: [
    'video:view',
    'video:stream',
    'video:upload',
    'video:edit',
    'video:delete',
    'profile:view',
    'profile:edit',
    'user:view',
    'user:create',
    'user:edit',
    'user:delete',
    'role:manage',
    'audit:view',
    'system:manage'
  ]
};

/**
 * Check if user can perform action on resource
 */
export const canAccessResource = (getResourceUserId) => {
  return async (req, res, next) => {
    try {
      // Admins can access any resource
      if (req.user.role === 'admin') {
        return next();
      }

      const resourceUserId = await getResourceUserId(req);

      if (!resourceUserId) {
        return res.status(400).json({
          success: false,
          message: 'Resource user ID not found'
        });
      }

      // Users can only access their own resources
      if (req.user.userId !== resourceUserId.toString()) {
        logger.warn(`Access denied: User ${req.user.userId} attempted to access resource owned by ${resourceUserId}`);
        return res.status(403).json({
          success: false,
          message: 'Access denied: You can only access your own resources'
        });
      }

      next();
    } catch (error) {
      logger.error('Resource access check error:', error);
      return res.status(500).json({
        success: false,
        message: 'Resource access check failed'
      });
    }
  };
};

/**
 * Rate limiting per role
 */
export const roleBasedRateLimit = {
  viewer: { windowMs: 15 * 60 * 1000, max: 100 },   // 100 requests per 15 minutes
  editor: { windowMs: 15 * 60 * 1000, max: 500 },   // 500 requests per 15 minutes
  admin: { windowMs: 15 * 60 * 1000, max: 1000 }    // 1000 requests per 15 minutes
};

export default {
  authorize,
  isAdmin,
  isEditor,
  isViewer,
  enforceTenantIsolation,
  hasPermission,
  canAccessResource,
  rolePermissions,
  roleBasedRateLimit,
  roleHierarchy
};
