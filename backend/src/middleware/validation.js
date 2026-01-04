/**
 * Validation Middleware
 * Comprehensive input validation for admin routes
 */

import { body, param, query } from 'express-validator';

/**
 * Validation rules for updating user role
 */
export const validateUserRoleUpdate = [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('role')
    .isIn(['viewer', 'editor', 'admin'])
    .withMessage('Role must be viewer, editor, or admin')
];

/**
 * Validation rules for updating user status
 */
export const validateUserStatusUpdate = [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('isActive')
    .isBoolean()
    .withMessage('isActive must be a boolean')
];

/**
 * Validation rules for user ID parameter
 */
export const validateUserId = [
  param('id').isMongoId().withMessage('Invalid user ID')
];

/**
 * Validation rules for audit log queries
 */
export const validateAuditLogQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('userId')
    .optional()
    .isMongoId()
    .withMessage('Invalid user ID'),
  query('action')
    .optional()
    .isString()
    .withMessage('Action must be a string'),
  query('resourceType')
    .optional()
    .isIn(['user', 'video', 'system', 'settings'])
    .withMessage('Invalid resource type'),
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid ISO 8601 date'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid ISO 8601 date')
];

/**
 * Validation rules for bulk user updates
 */
export const validateBulkUserUpdate = [
  body('userIds')
    .isArray({ min: 1 })
    .withMessage('userIds must be a non-empty array'),
  body('userIds.*')
    .isMongoId()
    .withMessage('Each userId must be a valid MongoDB ID'),
  body('updates')
    .isObject()
    .withMessage('updates must be an object'),
  body('updates.role')
    .optional()
    .isIn(['viewer', 'editor', 'admin'])
    .withMessage('Role must be viewer, editor, or admin'),
  body('updates.isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean')
];

/**
 * Validation rules for pagination queries
 */
export const validatePagination = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('sortBy')
    .optional()
    .isString()
    .withMessage('sortBy must be a string'),
  query('order')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('order must be asc or desc')
];

/**
 * Sanitize and validate search query
 */
export const validateSearch = [
  query('search')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query must not exceed 100 characters'),
  query('role')
    .optional()
    .isIn(['viewer', 'editor', 'admin'])
    .withMessage('Role filter must be viewer, editor, or admin')
];

export default {
  validateUserRoleUpdate,
  validateUserStatusUpdate,
  validateUserId,
  validateAuditLogQuery,
  validateBulkUserUpdate,
  validatePagination,
  validateSearch
};
