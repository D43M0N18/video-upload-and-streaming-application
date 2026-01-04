/**
 * Video Context
 * Manages video state and provides video-related methods
 */

import { createContext, useState, useContext, useCallback, useEffect } from 'react';
import { videoAPI } from '../services/api';
import socketService from '../services/socket';

const VideoContext = createContext(null);

export const useVideo = () => {
  const context = useContext(VideoContext);
  if (!context) {
    throw new Error('useVideo must be used within VideoProvider');
  }
  return context;
};

export const VideoProvider = ({ children }) => {
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);

  // Setup Socket.io event listeners for real-time video updates
  useEffect(() => {
    // Only set up socket listeners if user is authenticated
    const token = localStorage.getItem('accessToken');
    if (!token) {
      // No token means user is not logged in, skip socket setup
      return;
    }

    // Handle processing progress updates
    const handleProcessingProgress = (data) => {
      console.log('📊 Processing progress (VideoContext):', data);
      
      if (!data || !data.videoId) {
        console.warn('⚠️ Processing progress event missing videoId:', data);
        return;
      }
      
      // Update video in list
      setVideos(prev => prev.map(v => 
        (v.id === data.videoId || v._id === data.videoId)
          ? { 
              ...v, 
              status: data.status,
              processingProgress: data.progress,
              processingStage: data.stage
            }
          : v
      ));

      // Update selected video if it's the one being processed
      setSelectedVideo(prev => 
        (prev && (prev.id === data.videoId || prev._id === data.videoId))
          ? { 
              ...prev, 
              status: data.status,
              processingProgress: data.progress,
              processingStage: data.stage
            }
          : prev
      );
    };

    // Handle processing completion
    const handleProcessingComplete = (data) => {
      console.log('✅ Processing complete:', data);
      
      // Update video status directly instead of refetching
      // This avoids 403 errors if token is expired
      setVideos(prev => prev.map(v => 
        (v.id === data.videoId || v._id === data.videoId)
          ? { 
              ...v, 
              status: 'completed',
              processingProgress: 100,
              processingStage: 'complete',
              processedAt: new Date().toISOString()
            }
          : v
      ));

      setSelectedVideo(prev => 
        (prev && (prev.id === data.videoId || prev._id === data.videoId))
          ? { 
              ...prev, 
              status: 'completed',
              processingProgress: 100,
              processingStage: 'complete',
              processedAt: new Date().toISOString()
            }
          : prev
      );
      
      // Optionally try to refetch for full details (with error handling)
      if (data.videoId) {
        videoAPI.getById(data.videoId)
          .then(response => {
            const updatedVideo = response.data.data.video;
            
            setVideos(prev => prev.map(v => 
              (v.id === data.videoId || v._id === data.videoId)
                ? { ...v, ...updatedVideo }
                : v
            ));

            setSelectedVideo(prev => 
              (prev && (prev.id === data.videoId || prev._id === data.videoId))
                ? { ...prev, ...updatedVideo }
                : prev
            );
          })
          .catch(err => {
            // Silently fail - we already updated the status above
            console.log('Could not fetch full video details (using socket data):', err.response?.status);
          });
      }
    };

    // Handle processing failure
    const handleProcessingFailed = (data) => {
      console.error('❌ Processing failed:', data);
      
      // Update video status to failed
      setVideos(prev => prev.map(v => 
        (v.id === data.videoId || v._id === data.videoId)
          ? { ...v, status: 'failed', error: data.error }
          : v
      ));

      setSelectedVideo(prev => 
        (prev && (prev.id === data.videoId || prev._id === data.videoId))
          ? { ...prev, status: 'failed', error: data.error }
          : prev
      );
    };

    // Handle processing start
    const handleProcessingStart = (data) => {
      console.log('🚀 Processing started:', data);
      
      setVideos(prev => prev.map(v => 
        (v.id === data.videoId || v._id === data.videoId)
          ? { ...v, status: 'processing', processingProgress: 0 }
          : v
      ));
    };

    // Register event listeners
    // Note: socketService.on() will handle connection internally
    socketService.on('processing_progress', handleProcessingProgress);
    socketService.on('processing_complete', handleProcessingComplete);
    socketService.on('processing_failed', handleProcessingFailed);
    socketService.on('processing_start', handleProcessingStart);

    // Cleanup on unmount
    return () => {
      socketService.off('processing_progress', handleProcessingProgress);
      socketService.off('processing_complete', handleProcessingComplete);
      socketService.off('processing_failed', handleProcessingFailed);
      socketService.off('processing_start', handleProcessingStart);
    };
  }, []); // Empty dependency array - only run once on mount

  const fetchVideos = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      setError(null);
      const response = await videoAPI.getAll(params);
      setVideos(response.data.data.videos);
      return response.data.data;
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to fetch videos';
      setError(message);
      return { success: false, error: message };
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchVideoById = useCallback(async (id) => {
    try {
      setLoading(true);
      setError(null);
      const response = await videoAPI.getById(id);
      setSelectedVideo(response.data.data.video);
      return response.data.data.video;
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to fetch video';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const uploadVideo = async (formData, onProgress) => {
    try {
      setError(null);
      const response = await videoAPI.upload(formData, onProgress);
      
      // Add new video to list
      const newVideo = response.data.data.video;
      setVideos(prev => [newVideo, ...prev]);
      
      // Refresh stats after successful upload
      fetchStats().catch(err => console.log('Failed to refresh stats:', err));
      
      return { success: true, video: newVideo };
    } catch (err) {
      const message = err.response?.data?.message || 'Video upload failed';
      setError(message);
      return { success: false, error: message };
    }
  };

  const updateVideo = async (id, data) => {
    try {
      setError(null);
      const response = await videoAPI.update(id, data);
      
      // Update video in list (handle both id and _id)
      setVideos(prev => prev.map(v => 
        (v.id === id || v._id === id) ? response.data.data.video : v
      ));
      
      if (selectedVideo?.id === id || selectedVideo?._id === id) {
        setSelectedVideo(response.data.data.video);
      }
      
      return { success: true, video: response.data.data.video };
    } catch (err) {
      const message = err.response?.data?.message || 'Video update failed';
      setError(message);
      return { success: false, error: message };
    }
  };

  const deleteVideo = async (id) => {
    try {
      setError(null);
      await videoAPI.delete(id);
      
      // Remove video from list (handle both id and _id)
      setVideos(prev => prev.filter(v => v.id !== id && v._id !== id));
      
      if (selectedVideo?.id === id || selectedVideo?._id === id) {
        setSelectedVideo(null);
      }
      
      return { success: true };
    } catch (err) {
      const message = err.response?.data?.message || 'Video deletion failed';
      setError(message);
      return { success: false, error: message };
    }
  };

  const getVideoStatus = async (id) => {
    try {
      const response = await videoAPI.getStatus(id);
      return response.data.data;
    } catch (err) {
      console.error('Failed to get video status:', err);
      return null;
    }
  };

  const fetchStats = async () => {
    try {
      const response = await videoAPI.getStats();
      setStats(response.data.data);
      return response.data.data;
    } catch (err) {
      console.error('Failed to fetch stats:', err);
      return null;
    }
  };

  const updateVideoInList = useCallback((videoId, updates) => {
    setVideos(prev => prev.map(v => 
      v.id === videoId || v._id === videoId 
        ? { ...v, ...updates } 
        : v
    ));
  }, []);

  const value = {
    videos,
    selectedVideo,
    loading,
    error,
    stats,
    fetchVideos,
    fetchVideoById,
    uploadVideo,
    updateVideo,
    deleteVideo,
    getVideoStatus,
    fetchStats,
    updateVideoInList,
    setSelectedVideo
  };

  return <VideoContext.Provider value={value}>{children}</VideoContext.Provider>;
};

export default VideoContext;
