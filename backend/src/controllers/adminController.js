/**
 * Admin Controller
 * Handles administrative functions like user management
 */

import User from '../models/User.js';
import Video from '../models/Video.js';
import AuditLog from '../models/AuditLog.js';
import logger from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import adminService from '../services/adminService.js';

/**
 * Get all users
 * GET /api/admin/users
 */
export const getAllUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, role, search, sortBy = 'createdAt', order = 'desc' } = req.query;

  // Build filter
  const filter = {};
  if (role) filter.role = role;
  if (search) {
    filter.$or = [
      { email: { $regex: search, $options: 'i' } },
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } }
    ];
  }

  // Build sort
  const sort = {};
  sort[sortBy] = order === 'asc' ? 1 : -1;

  // Pagination
  const skip = (parseInt(page) - 1) * parseInt(limit);

  // Execute query
  const users = await User.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit))
    .select('-refreshToken');

  const total = await User.countDocuments(filter);

  logger.info(`Admin ${req.user.userId} listed users`);

  res.json({
    success: true,
    data: {
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    }
  });
});

/**
 * Get user by ID
 * GET /api/admin/users/:id
 */
export const getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const user = await User.findById(id).select('-refreshToken');

  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }

  // Get user's video count
  const videoCount = await Video.countDocuments({ userId: id });

  logger.info(`Admin ${req.user.userId} viewed user ${id}`);

  res.json({
    success: true,
    data: {
      user,
      stats: {
        videoCount
      }
    }
  });
});

/**
 * Update user role
 * PUT /api/admin/users/:id/role
 */
export const updateUserRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  const validRoles = ['viewer', 'editor', 'admin'];
  
  if (!validRoles.includes(role)) {
    return res.status(400).json({
      success: false,
      message: `Invalid role. Must be one of: ${validRoles.join(', ')}`
    });
  }

  const result = await adminService.changeUserRole(id, role, req.user, req);

  res.json({
    success: true,
    message: result.changed ? 'User role updated successfully' : result.message,
    data: {
      user: {
        id: result.user._id,
        email: result.user.email,
        fullName: result.user.fullName,
        oldRole: result.oldRole,
        newRole: result.user.role
      }
    }
  });
});

/**
 * Activate/Deactivate user
 * PUT /api/admin/users/:id/status
 */
export const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { isActive } = req.body;

  if (typeof isActive !== 'boolean') {
    return res.status(400).json({
      success: false,
      message: 'isActive must be a boolean value'
    });
  }

  const result = await adminService.toggleUserStatus(id, isActive, req.user, req);

  res.json({
    success: true,
    message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
    data: {
      user: {
        id: result.user._id,
        email: result.user.email,
        isActive: result.user.isActive
      }
    }
  });
});

/**
 * Delete user
 * DELETE /api/admin/users/:id
 */
export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const result = await adminService.deleteUserAccount(id, req.user, req);

  res.json({
    success: true,
    message: 'User and associated videos deleted successfully',
    data: {
      deletedVideos: result.videoCount
    }
  });
});

/**
 * Get system statistics
 * GET /api/admin/stats
 */
export const getSystemStats = asyncHandler(async (req, res) => {
  const stats = await adminService.getSystemStatistics();

  logger.info(`Admin ${req.user.userId} viewed system stats`);

  res.json({
    success: true,
    data: stats
  });
});

/**
 * Get audit logs
 * GET /api/admin/audit-logs
 */
export const getAuditLogs = asyncHandler(async (req, res) => {
  const { 
    page, 
    limit, 
    userId, 
    action, 
    resourceType, 
    startDate, 
    endDate 
  } = req.query;

  const filters = {
    userId,
    action,
    resourceType,
    startDate,
    endDate
  };

  const options = {
    page: page || 1,
    limit: limit || 50,
    sortBy: 'createdAt',
    order: 'desc'
  };

  const result = await adminService.getAuditLogs(filters, options);

  logger.info(`Admin ${req.user.userId} viewed audit logs`);

  res.json({
    success: true,
    data: result
  });
});

/**
 * Get user activity
 * GET /api/admin/users/:id/activity
 */
export const getUserActivity = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const activity = await adminService.getUserActivity(id);

  logger.info(`Admin ${req.user.userId} viewed activity for user ${id}`);

  res.json({
    success: true,
    data: activity
  });
});

/**
 * Get dashboard metrics
 * GET /api/admin/dashboard
 */
export const getDashboardMetrics = asyncHandler(async (req, res) => {
  const metrics = await adminService.getDashboardMetrics();

  logger.info(`Admin ${req.user.userId} viewed dashboard metrics`);

  res.json({
    success: true,
    data: metrics
  });
});

/**
 * Bulk update users
 * PUT /api/admin/users/bulk
 */
export const bulkUpdateUsers = asyncHandler(async (req, res) => {
  const { userIds, updates } = req.body;

  if (!Array.isArray(userIds) || userIds.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'userIds must be a non-empty array'
    });
  }

  if (!updates || typeof updates !== 'object') {
    return res.status(400).json({
      success: false,
      message: 'updates object is required'
    });
  }

  const result = await adminService.bulkUpdateUsers(userIds, updates, req.user, req);

  res.json({
    success: true,
    message: `Successfully updated ${result.modifiedCount} users`,
    data: {
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount
    }
  });
});
