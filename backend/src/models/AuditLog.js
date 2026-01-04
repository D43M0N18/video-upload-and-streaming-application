/**
 * AuditLog Model
 * Tracks administrative actions and security events for compliance
 */

import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  // Who performed the action
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false, // Optional - for failed login attempts where user doesn't exist
    index: true
  },
  userEmail: {
    type: String,
    required: false, // Optional - for system actions
    default: 'system'
  },
  userRole: {
    type: String,
    required: false, // Optional - for system actions
    default: 'system'
  },
  
  // What action was performed
  action: {
    type: String,
    required: true,
    enum: [
      'USER_CREATED',
      'USER_UPDATED',
      'USER_DELETED',
      'USER_ROLE_CHANGED',
      'USER_STATUS_CHANGED',
      'USER_LOGIN',
      'USER_LOGOUT',
      'USER_LOGIN_FAILED',
      'VIDEO_UPLOADED',
      'VIDEO_DELETED',
      'VIDEO_UPDATED',
      'SETTINGS_CHANGED',
      'PASSWORD_CHANGED',
      'PASSWORD_RESET_REQUESTED',
      'EMAIL_CHANGED',
      'PERMISSION_GRANTED',
      'PERMISSION_REVOKED',
      'SYSTEM_CONFIG_CHANGED'
    ],
    index: true
  },
  
  // Target resource
  resourceType: {
    type: String,
    enum: ['user', 'video', 'system', 'settings'],
    index: true
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
    index: true
  },
  
  // Details about the change
  changes: {
    type: mongoose.Schema.Types.Mixed
  },
  
  // Metadata
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  },
  
  // Status
  status: {
    type: String,
    enum: ['success', 'failure', 'pending'],
    default: 'success',
    index: true
  },
  errorMessage: {
    type: String
  },
  
  // Additional context
  metadata: {
    type: mongoose.Schema.Types.Mixed
  },
  
  // Tenant isolation
  tenantId: {
    type: String,
    default: 'default',
    index: true
  }
}, {
  timestamps: true,
  // Make immutable - audit logs should never be modified
  strict: true
});

// Indexes for efficient querying
auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });
auditLogSchema.index({ resourceType: 1, resourceId: 1 });
auditLogSchema.index({ tenantId: 1, createdAt: -1 });

// Prevent updates to audit logs
auditLogSchema.pre('save', function(next) {
  if (!this.isNew) {
    const error = new Error('Audit logs are immutable and cannot be modified');
    return next(error);
  }
  next();
});

// Static method to create audit log
auditLogSchema.statics.log = async function(logData) {
  try {
    const log = new this(logData);
    await log.save();
    return log;
  } catch (error) {
    console.error('Failed to create audit log:', error);
    // Don't throw - audit log failures shouldn't break the main flow
    return null;
  }
};

// Alias for log method (for compatibility)
auditLogSchema.statics.logAction = async function(data) {
  // Map common action names to schema enum values
  const actionMap = {
    'login': 'USER_LOGIN',
    'logout': 'USER_LOGOUT',
    'register': 'USER_CREATED',
    'login_failed': 'USER_LOGIN_FAILED',
    'user_created': 'USER_CREATED',
    'user_updated': 'USER_UPDATED',
    'user_deleted': 'USER_DELETED',
    'password_changed': 'PASSWORD_CHANGED',
    'video_uploaded': 'VIDEO_UPLOADED',
    'video_deleted': 'VIDEO_DELETED',
    'video_updated': 'VIDEO_UPDATED'
  };

  const actionKey = data.action?.toLowerCase().replace(/[- ]/g, '_');
  const mappedAction = actionMap[actionKey] || data.action?.toUpperCase().replace(/[- ]/g, '_');

  // Transform the new format to the old schema format
  const logData = {
    userId: data.userId || null,
    userEmail: data.details?.email || data.email || 'unknown',
    userRole: data.details?.role || 'unknown',
    action: mappedAction || 'SYSTEM_CONFIG_CHANGED',
    resourceType: data.resourceType || (data.action?.includes('user') ? 'user' : 'system'),
    resourceId: data.targetUserId || data.resourceId || null,
    changes: data.details || {},
    ipAddress: data.ipAddress,
    userAgent: data.userAgent,
    status: data.status || 'success',
    errorMessage: data.error || null,
    metadata: data.metadata || {},
    tenantId: data.tenantId || 'default'
  };

  return this.log(logData);
};

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;
