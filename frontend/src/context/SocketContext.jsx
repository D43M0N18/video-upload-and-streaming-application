/**
 * Socket Context
 * Provides real-time socket connection and event handling
 */

import { createContext, useContext, useEffect } from 'react';
import socketService from '../services/socket';
import { useAuth } from './AuthContext';
import { useVideo } from './VideoContext';

const SocketContext = createContext(null);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const { updateVideoInList } = useVideo();

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    // Socket event handlers
    const handleProcessingStart = (data) => {
      console.log('Processing started:', data);
      updateVideoInList(data.videoId, {
        status: 'processing'
      });
    };

    const handleProcessingProgress = (data) => {
      console.log('Processing progress:', data);
      updateVideoInList(data.videoId, {
        status: 'processing',
        progress: data.progress,
        currentStage: data.stage
      });
    };

    const handleProcessingComplete = (data) => {
      console.log('Processing complete:', data);
      updateVideoInList(data.videoId, {
        status: 'completed',
        progress: 100,
        processedAt: new Date().toISOString()
      });
    };

    const handleProcessingFailed = (data) => {
      console.log('Processing failed:', data);
      updateVideoInList(data.videoId, {
        status: 'failed',
        error: data.error
      });
    };

    // Subscribe to events
    socketService.onProcessingStart(handleProcessingStart);
    socketService.onProcessingProgress(handleProcessingProgress);
    socketService.onProcessingComplete(handleProcessingComplete);
    socketService.onProcessingFailed(handleProcessingFailed);

    // Cleanup
    return () => {
      socketService.offProcessingStart(handleProcessingStart);
      socketService.offProcessingProgress(handleProcessingProgress);
      socketService.offProcessingComplete(handleProcessingComplete);
      socketService.offProcessingFailed(handleProcessingFailed);
    };
  }, [isAuthenticated, updateVideoInList]);

  const value = {
    socket: socketService,
    isConnected: socketService.isConnected()
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export default SocketContext;
