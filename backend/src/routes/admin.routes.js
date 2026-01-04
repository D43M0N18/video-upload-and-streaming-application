/**
 * Admin Routes
 * Handles administrative functions
 */

import express from 'express';
import authenticateToken from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import {
  getAllUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
  deleteUser,
  getSystemStats,
  getAuditLogs,
  getUserActivity,
  getDashboardMetrics,
  bulkUpdateUsers
} from '../controllers/adminController.js';
import { validate } from '../utils/validators.js';
import { body, param } from 'express-validator';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticateToken);
router.use(authorize('admin'));

/**
 * @route   GET /api/admin/stats
 * @desc    Get system statistics
 * @access  Private (Admin only)
 */
router.get('/stats', getSystemStats);

/**
 * @route   GET /api/admin/dashboard
 * @desc    Get dashboard metrics
 * @access  Private (Admin only)
 */
router.get('/dashboard', getDashboardMetrics);

/**
 * @route   GET /api/admin/audit-logs
 * @desc    Get audit logs with filtering
 * @access  Private (Admin only)
 */
router.get('/audit-logs', getAuditLogs);

/**
 * @route   GET /api/admin/users
 * @desc    Get all users
 * @access  Private (Admin only)
 */
router.get('/users', getAllUsers);

/**
 * @route   GET /api/admin/users/:id
 * @desc    Get user by ID
 * @access  Private (Admin only)
 */
router.get(
  '/users/:id',
  [
    param('id').isMongoId().withMessage('Invalid user ID')
  ],
  validate,
  getUserById
);

/**
 * @route   GET /api/admin/users/:id/activity
 * @desc    Get user activity and history
 * @access  Private (Admin only)
 */
router.get(
  '/users/:id/activity',
  [
    param('id').isMongoId().withMessage('Invalid user ID')
  ],
  validate,
  getUserActivity
);

/**
 * @route   PUT /api/admin/users/:id/role
 * @desc    Update user role
 * @access  Private (Admin only)
 */
router.put(
  '/users/:id/role',
  [
    param('id').isMongoId().withMessage('Invalid user ID'),
    body('role')
      .isIn(['viewer', 'editor', 'admin'])
      .withMessage('Role must be viewer, editor, or admin')
  ],
  validate,
  updateUserRole
);

/**
 * @route   PUT /api/admin/users/:id/status
 * @desc    Activate/Deactivate user
 * @access  Private (Admin only)
 */
router.put(
  '/users/:id/status',
  [
    param('id').isMongoId().withMessage('Invalid user ID'),
    body('isActive')
      .isBoolean()
      .withMessage('isActive must be a boolean')
  ],
  validate,
  updateUserStatus
);

/**
 * @route   DELETE /api/admin/users/:id
 * @desc    Delete user
 * @access  Private (Admin only)
 */
router.delete(
  '/users/:id',
  [
    param('id').isMongoId().withMessage('Invalid user ID')
  ],
  validate,
  deleteUser
);

/**
 * @route   PUT /api/admin/users/bulk
 * @desc    Bulk update users
 * @access  Private (Admin only)
 */
router.put(
  '/users/bulk',
  [
    body('userIds')
      .isArray({ min: 1 })
      .withMessage('userIds must be a non-empty array'),
    body('userIds.*')
      .isMongoId()
      .withMessage('Each userId must be a valid MongoDB ID'),
    body('updates')
      .isObject()
      .withMessage('updates must be an object')
  ],
  validate,
  bulkUpdateUsers
);

export default router;
