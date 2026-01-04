/**
 * Socket.io Configuration
 * Handles real-time communication for video processing updates
 */

import logger from '../utils/logger.js';
import { verifyToken } from './jwt.js';

let io;

/**
 * Initialize Socket.io server with authentication
 * @param {Server} socketServer - Socket.io server instance
 */
export const initializeSocket = (socketServer) => {
  io = socketServer;

  // Authentication middleware for socket connections
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        logger.warn('Socket connection attempted without token');
        return next(new Error('Authentication token required'));
      }

      const decoded = verifyToken(token);
      socket.userId = decoded.userId;
      socket.tenantId = decoded.tenantId;
      socket.role = decoded.role;
      
      logger.info(`Socket authenticated for user: ${socket.userId}`);
      next();
    } catch (error) {
      logger.error('Socket authentication failed:', error.message);
      next(new Error('Authentication failed'));
    }
  });

  // Handle connections
  io.on('connection', (socket) => {
    logger.info(`Client connected: ${socket.id} (User: ${socket.userId})`);

    // Join user-specific room for isolated updates
    socket.join(`user:${socket.userId}`);
    
    // Join tenant-specific room for multi-tenant isolation
    if (socket.tenantId) {
      socket.join(`tenant:${socket.tenantId}`);
    }

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      logger.info(`Client disconnected: ${socket.id} (Reason: ${reason})`);
    });

    // Handle errors
    socket.on('error', (error) => {
      logger.error(`Socket error for ${socket.id}:`, error);
    });

    // Example: Client requesting processing status
    socket.on('request_status', (data) => {
      logger.info(`Status requested by ${socket.userId}:`, data);
      // Emit status back to client
      socket.emit('status_update', {
        message: 'Status update received',
        timestamp: new Date().toISOString()
      });
    });
  });

  logger.info('Socket.io initialized successfully');
};

/**
 * Get Socket.io instance
 * @returns {Server} Socket.io server instance
 */
export const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized');
  }
  return io;
};

/**
 * Emit event to specific user
 * @param {String} userId - User ID
 * @param {String} event - Event name
 * @param {Object} data - Event data
 */
export const emitToUser = (userId, event, data) => {
  if (!io) {
    logger.error('Cannot emit: Socket.io not initialized');
    return;
  }
  
  io.to(`user:${userId}`).emit(event, {
    ...data,
    timestamp: new Date().toISOString()
  });
  
  logger.info(`Emitted '${event}' to user ${userId}`);
};

/**
 * Emit event to specific tenant
 * @param {String} tenantId - Tenant ID
 * @param {String} event - Event name
 * @param {Object} data - Event data
 */
export const emitToTenant = (tenantId, event, data) => {
  if (!io) {
    logger.error('Cannot emit: Socket.io not initialized');
    return;
  }
  
  io.to(`tenant:${tenantId}`).emit(event, {
    ...data,
    timestamp: new Date().toISOString()
  });
  
  logger.info(`Emitted '${event}' to tenant ${tenantId}`);
};

/**
 * Emit event to all connected clients
 * @param {String} event - Event name
 * @param {Object} data - Event data
 */
export const emitToAll = (event, data) => {
  if (!io) {
    logger.error('Cannot emit: Socket.io not initialized');
    return;
  }
  
  io.emit(event, {
    ...data,
    timestamp: new Date().toISOString()
  });
  
  logger.info(`Emitted '${event}' to all clients`);
};

export default {
  initializeSocket,
  getIO,
  emitToUser,
  emitToTenant,
  emitToAll
};
