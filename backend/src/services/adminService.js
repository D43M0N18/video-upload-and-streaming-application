/**
 * Admin Service
 * Business logic for administrative operations
 */

import User from '../models/User.js';
import Video from '../models/Video.js';
import AuditLog from '../models/AuditLog.js';
import logger from '../utils/logger.js';

/**
 * Helper to extract IP address from request
 */
const getIpAddress = (req) => {
  return req.headers['x-forwarded-for']?.split(',')[0]?.trim() || 
         req.headers['x-real-ip'] || 
         req.connection?.remoteAddress || 
         req.socket?.remoteAddress || 
         'unknown';
};

/**
 * Helper to create audit log entry
 */
export const createAuditLog = async (data, req) => {
  const auditData = {
    userId: req.user.userId,
    userEmail: req.user.email,
    userRole: req.user.role,
    tenantId: req.user.tenantId,
    ipAddress: getIpAddress(req),
    userAgent: req.headers['user-agent'],
    ...data
  };

  return await AuditLog.log(auditData);
};

/**
 * Change user role with audit logging
 */
export const changeUserRole = async (userId, newRole, adminUser, req) => {
  const user = await User.findById(userId);
  
  if (!user) {
    throw new Error('User not found');
  }

  const oldRole = user.role;
  
  if (oldRole === newRole) {
    return { user, changed: false, message: 'User already has this role' };
  }

  user.role = newRole;
  await user.save();

  // Create audit log
  await createAuditLog({
    action: 'USER_ROLE_CHANGED',
    resourceType: 'user',
    resourceId: userId,
    changes: {
      field: 'role',
      oldValue: oldRole,
      newValue: newRole
    },
    metadata: {
      targetUserEmail: user.email
    }
  }, req);

  logger.info(`Admin ${adminUser.userId} changed role of user ${userId} from ${oldRole} to ${newRole}`);

  return { user, changed: true, oldRole, newRole };
};

/**
 * Toggle user active status with audit logging
 */
export const toggleUserStatus = async (userId, isActive, adminUser, req) => {
  // Prevent self-deactivation
  if (userId === adminUser.userId && !isActive) {
    throw new Error('Cannot deactivate your own account');
  }

  const user = await User.findById(userId);
  
  if (!user) {
    throw new Error('User not found');
  }

  const oldStatus = user.isActive;
  user.isActive = isActive;
  await user.save();

  // Create audit log
  await createAuditLog({
    action: 'USER_STATUS_CHANGED',
    resourceType: 'user',
    resourceId: userId,
    changes: {
      field: 'isActive',
      oldValue: oldStatus,
      newValue: isActive
    },
    metadata: {
      targetUserEmail: user.email,
      action: isActive ? 'activated' : 'deactivated'
    }
  }, req);

  logger.info(`Admin ${adminUser.userId} ${isActive ? 'activated' : 'deactivated'} user ${userId}`);

  return { user, oldStatus };
};

/**
 * Delete user with cascade and audit logging
 */
export const deleteUserAccount = async (userId, adminUser, req) => {
  // Prevent self-deletion
  if (userId === adminUser.userId) {
    throw new Error('Cannot delete your own account');
  }

  const user = await User.findById(userId);
  
  if (!user) {
    throw new Error('User not found');
  }

  // Get user's video count before deletion
  const videoCount = await Video.countDocuments({ userId });

  // Delete user's videos
  await Video.deleteMany({ userId });

  // Delete user
  await User.findByIdAndDelete(userId);

  // Create audit log
  await createAuditLog({
    action: 'USER_DELETED',
    resourceType: 'user',
    resourceId: userId,
    changes: {
      deletedUser: {
        email: user.email,
        role: user.role,
        videosDeleted: videoCount
      }
    },
    metadata: {
      targetUserEmail: user.email,
      videoCount
    }
  }, req);

  logger.info(`Admin ${adminUser.userId} deleted user ${userId} and ${videoCount} associated videos`);

  return { user, videoCount };
};

/**
 * Get audit logs with filtering
 */
export const getAuditLogs = async (filters = {}, options = {}) => {
  const query = {};

  // Apply filters
  if (filters.userId) query.userId = filters.userId;
  if (filters.action) query.action = filters.action;
  if (filters.resourceType) query.resourceType = filters.resourceType;
  if (filters.resourceId) query.resourceId = filters.resourceId;
  if (filters.status) query.status = filters.status;
  if (filters.tenantId) query.tenantId = filters.tenantId;

  // Date range filter
  if (filters.startDate || filters.endDate) {
    query.createdAt = {};
    if (filters.startDate) query.createdAt.$gte = new Date(filters.startDate);
    if (filters.endDate) query.createdAt.$lte = new Date(filters.endDate);
  }

  return await AuditLog.findWithPagination(query, options);
};

/**
 * Get system statistics
 */
export const getSystemStatistics = async () => {
  const [
    totalUsers,
    activeUsers,
    totalVideos,
    videosByStatus,
    usersByRole,
    recentRegistrations,
    storageStats
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isActive: true }),
    Video.countDocuments(),
    Video.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]),
    User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]),
    User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select('email firstName lastName role createdAt'),
    Video.aggregate([
      {
        $group: {
          _id: null,
          totalSize: { $sum: '$fileSize' },
          avgSize: { $avg: '$fileSize' },
          maxSize: { $max: '$fileSize' }
        }
      }
    ])
  ]);

  return {
    users: {
      total: totalUsers,
      active: activeUsers,
      inactive: totalUsers - activeUsers,
      byRole: usersByRole.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {})
    },
    videos: {
      total: totalVideos,
      byStatus: videosByStatus.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {})
    },
    storage: storageStats[0] || {
      totalSize: 0,
      avgSize: 0,
      maxSize: 0
    },
    recentActivity: {
      recentRegistrations
    }
  };
};

/**
 * Get user activity summary
 */
export const getUserActivity = async (userId) => {
  const [user, videoCount, recentVideos, auditLogs] = await Promise.all([
    User.findById(userId).select('-password -refreshToken'),
    Video.countDocuments({ userId }),
    Video.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title status duration fileSize createdAt'),
    AuditLog.find({ userId })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('action resourceType status createdAt')
  ]);

  if (!user) {
    throw new Error('User not found');
  }

  return {
    user,
    stats: {
      videoCount,
      lastLogin: user.lastLogin,
      accountAge: Math.floor((Date.now() - user.createdAt) / (1000 * 60 * 60 * 24)) // days
    },
    recentVideos,
    recentActivity: auditLogs
  };
};

/**
 * Bulk user operations
 */
export const bulkUpdateUsers = async (userIds, updates, adminUser, req) => {
  const validUpdates = {};
  
  if (updates.role && ['viewer', 'editor', 'admin'].includes(updates.role)) {
    validUpdates.role = updates.role;
  }
  
  if (typeof updates.isActive === 'boolean') {
    validUpdates.isActive = updates.isActive;
  }

  if (Object.keys(validUpdates).length === 0) {
    throw new Error('No valid updates provided');
  }

  const result = await User.updateMany(
    { _id: { $in: userIds } },
    { $set: validUpdates }
  );

  // Create audit log
  await createAuditLog({
    action: 'USER_UPDATED',
    resourceType: 'user',
    changes: {
      bulkUpdate: true,
      userCount: userIds.length,
      updates: validUpdates
    },
    metadata: {
      userIds,
      modifiedCount: result.modifiedCount
    }
  }, req);

  logger.info(`Admin ${adminUser.userId} performed bulk update on ${userIds.length} users`);

  return result;
};

/**
 * Get dashboard metrics
 */
export const getDashboardMetrics = async () => {
  const now = new Date();
  const last24h = new Date(now - 24 * 60 * 60 * 1000);
  const last7d = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const last30d = new Date(now - 30 * 24 * 60 * 60 * 1000);

  const [
    newUsersToday,
    newUsersWeek,
    newUsersMonth,
    newVideosToday,
    newVideosWeek,
    newVideosMonth,
    activeUsersToday,
    processingVideos,
    failedVideos,
    recentErrors
  ] = await Promise.all([
    User.countDocuments({ createdAt: { $gte: last24h } }),
    User.countDocuments({ createdAt: { $gte: last7d } }),
    User.countDocuments({ createdAt: { $gte: last30d } }),
    Video.countDocuments({ createdAt: { $gte: last24h } }),
    Video.countDocuments({ createdAt: { $gte: last7d } }),
    Video.countDocuments({ createdAt: { $gte: last30d } }),
    User.countDocuments({ lastLogin: { $gte: last24h } }),
    Video.countDocuments({ status: 'processing' }),
    Video.countDocuments({ status: 'failed' }),
    AuditLog.find({ status: 'failure', createdAt: { $gte: last24h } })
      .sort({ createdAt: -1 })
      .limit(10)
  ]);

  return {
    users: {
      newToday: newUsersToday,
      newThisWeek: newUsersWeek,
      newThisMonth: newUsersMonth,
      activeToday: activeUsersToday
    },
    videos: {
      newToday: newVideosToday,
      newThisWeek: newVideosWeek,
      newThisMonth: newVideosMonth,
      processing: processingVideos,
      failed: failedVideos
    },
    system: {
      recentErrors: recentErrors.length,
      errorDetails: recentErrors
    }
  };
};

export default {
  changeUserRole,
  toggleUserStatus,
  deleteUserAccount,
  getAuditLogs,
  getSystemStatistics,
  getUserActivity,
  bulkUpdateUsers,
  getDashboardMetrics,
  createAuditLog
};
