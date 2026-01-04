/**
 * Socket Service
 * Manages WebSocket connection for real-time updates
 */

import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

class SocketService {
  constructor() {
    this.socket = null;
    this.listeners = new Map();
    this.isConnecting = false; // Prevent duplicate connection attempts
  }

  connect(token) {
    // If already connected, return existing socket
    if (this.socket?.connected) {
      return this.socket;
    }

    // If currently connecting, wait and return
    if (this.isConnecting) {
      return this.socket;
    }

    this.isConnecting = true;

    this.socket = io(SOCKET_URL, {
      auth: {
        token
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      transports: ['websocket', 'polling'] // Try websocket first, fallback to polling
    });

    this.socket.on('connect', () => {
      console.log('✅ Socket connected:', this.socket.id);
      this.isConnecting = false;
      
      // Re-attach all stored listeners on reconnection
      this.listeners.forEach((callbacks, event) => {
        callbacks.forEach(callback => {
          this.socket.on(event, callback);
        });
      });
    });

    this.socket.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
      this.isConnecting = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ Socket connection error:', error.message);
      this.isConnecting = false;
      
      // If authentication error, clear tokens and notify user
      if (error.message.includes('Authentication') || error.message.includes('jwt')) {
        console.warn('⚠️  Socket authentication failed - token may be expired');
        console.log('💡 Please logout and login again to refresh your session');
      }
    });

    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.listeners.clear();
    }
  }

  on(event, callback) {
    // Check if user is authenticated before setting up listeners
    const token = localStorage.getItem('accessToken');
    if (!token) {
      // Silently skip - user is not logged in
      return;
    }

    // Store listener for later registration and cleanup
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    
    // Check if this callback is already registered
    const eventListeners = this.listeners.get(event);
    if (eventListeners.includes(callback)) {
      return; // Already registered, skip
    }
    
    eventListeners.push(callback);

    // If socket exists and is connected, attach listener immediately
    if (this.socket?.connected) {
      this.socket.on(event, callback);
    } else if (!this.socket && !this.isConnecting) {
      // Auto-connect if socket doesn't exist and we're not already connecting
      this.connect(token);
      // Listener will be attached when 'connect' event fires
    }
    // If socket is connecting or disconnected, listener will attach on next 'connect' event
  }

  off(event, callback) {
    if (!this.socket) return;

    if (callback) {
      this.socket.off(event, callback);
      
      // Remove from stored listeners
      const eventListeners = this.listeners.get(event);
      if (eventListeners) {
        const index = eventListeners.indexOf(callback);
        if (index > -1) {
          eventListeners.splice(index, 1);
        }
      }
    } else {
      this.socket.off(event);
      this.listeners.delete(event);
    }
  }

  emit(event, data) {
    if (!this.socket) {
      console.warn('Socket not connected. Call connect() first.');
      return;
    }

    this.socket.emit(event, data);
  }

  // Convenience methods for common events
  onProcessingStart(callback) {
    this.on('processing_start', callback);
  }

  onProcessingProgress(callback) {
    this.on('processing_progress', callback);
  }

  onProcessingComplete(callback) {
    this.on('processing_complete', callback);
  }

  onProcessingFailed(callback) {
    this.on('processing_failed', callback);
  }

  offProcessingStart(callback) {
    this.off('processing_start', callback);
  }

  offProcessingProgress(callback) {
    this.off('processing_progress', callback);
  }

  offProcessingComplete(callback) {
    this.off('processing_complete', callback);
  }

  offProcessingFailed(callback) {
    this.off('processing_failed', callback);
  }

  isConnected() {
    return this.socket?.connected || false;
  }
}

// Export singleton instance
const socketService = new SocketService();
export default socketService;
