/**
 * Processing Status Component
 * Shows real-time video processing progress with detailed stages
 */

import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import socketService from '../../services/socket';

const ProcessingStatus = ({ video }) => {
  // Early return if no video or no valid ID
  if (!video || (!video._id && !video.id)) {
    return null;
  }

  const videoId = useMemo(() => video._id || video.id, [video._id, video.id]);
  const mountedRef = useRef(false);

  const [processing, setProcessing] = useState({
    status: video?.status || 'pending',
    progress: video?.processingProgress || 0,
    stage: video?.processingStage || 'waiting',
    message: 'Waiting to start...'
  });

  // Initialize from video prop only once
  useEffect(() => {
    if (video && !mountedRef.current) {
      setProcessing({
        status: video.status || 'pending',
        progress: video.processingProgress || 0,
        stage: video.processingStage || 'waiting',
        message: getStageMessage(video.processingStage || 'waiting', video.processingProgress || 0)
      });
      mountedRef.current = true;
    }
  }, [video?.status, video?.processingProgress, video?.processingStage]);

  const getStageMessage = useCallback((stage, progress) => {
    const stages = {
      extracting_metadata: '🔍 Analyzing video properties...',
      metadata_extracted: '✓ Metadata extraction complete',
      sensitivity_analysis_start: '🎬 Starting content analysis...',
      extracting_frames: '📸 Extracting key frames for analysis...',
      analyzing_frames: '🔬 Analyzing video content for safety...',
      analyzing_frame_1: '🔬 Analyzing frame 1 of 5...',
      analyzing_frame_2: '🔬 Analyzing frame 2 of 5...',
      analyzing_frame_3: '🔬 Analyzing frame 3 of 5...',
      analyzing_frame_4: '🔬 Analyzing frame 4 of 5...',
      analyzing_frame_5: '🔬 Analyzing frame 5 of 5...',
      sensitivity_analysis_complete: '✓ Content analysis complete - All checks passed',
      finalizing: '🎉 Finalizing your video...',
      complete: '✅ Video is ready to stream!',
      waiting: '⏳ Queued for processing...',
      processing: `⚙️ Processing... ${Math.round(progress)}%`
    };

    return stages[stage] || stages.processing;
  }, []);

  // Socket event handlers with useCallback to prevent re-renders
  const handleProcessingUpdate = useCallback((data) => {
    if (!data || !data.videoId || data.videoId !== videoId) return;
    
    setProcessing(prev => ({
      ...prev,
      status: data.status || 'processing',
      progress: data.progress || 0,
      stage: data.stage || 'processing',
      message: getStageMessage(data.stage, data.progress)
    }));
  }, [videoId, getStageMessage]);

  const handleProcessingComplete = useCallback((data) => {
    if (!data || !data.videoId || data.videoId !== videoId) return;
    
    setProcessing({
      status: 'completed',
      progress: 100,
      stage: 'complete',
      message: 'Processing complete!'
    });
  }, [videoId]);

  const handleProcessingFailed = useCallback((data) => {
    if (!data || !data.videoId || data.videoId !== videoId) return;
    
    setProcessing({
      status: 'failed',
      progress: 0,
      stage: 'error',
      message: data.error || 'Processing failed'
    });
  }, [videoId]);

  const handleProcessingStart = useCallback((data) => {
    if (!data || !data.videoId || data.videoId !== videoId) return;
    
    setProcessing({
      status: 'processing',
      progress: 0,
      stage: 'initializing',
      message: 'Starting processing...'
    });
  }, [videoId]);

  // Setup socket listeners only once per videoId
  useEffect(() => {
    if (!videoId) return;

    // Connect socket events
    socketService.on('processing_progress', handleProcessingUpdate);
    socketService.on('processing_complete', handleProcessingComplete);
    socketService.on('processing_failed', handleProcessingFailed);
    socketService.on('processing_start', handleProcessingStart);

    // Cleanup
    return () => {
      socketService.off('processing_progress', handleProcessingUpdate);
      socketService.off('processing_complete', handleProcessingComplete);
      socketService.off('processing_failed', handleProcessingFailed);
      socketService.off('processing_start', handleProcessingStart);
    };
  }, [videoId, handleProcessingUpdate, handleProcessingComplete, handleProcessingFailed, handleProcessingStart]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
      case 'queued':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'processing':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
      case 'queued':
        return '⏳';
      case 'processing':
        return '⚙️';
      case 'completed':
        return '✅';
      case 'failed':
        return '❌';
      default:
        return '📹';
    }
  };

  if (!video) {
    return null;
  }

  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-gradient-to-br from-white to-gray-50">
      {/* Status Badge */}
      <div className="flex items-center justify-between mb-3">
        <div className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium border ${getStatusColor(processing.status)}`}>
          <span className="mr-2 text-base">{getStatusIcon(processing.status)}</span>
          <span>{processing.status.charAt(0).toUpperCase() + processing.status.slice(1)}</span>
        </div>
        {processing.status === 'processing' && (
          <div className="flex flex-col items-end">
            <span className="text-2xl font-bold text-blue-600">
              {Math.round(processing.progress)}%
            </span>
            <span className="text-xs text-gray-500">Complete</span>
          </div>
        )}
      </div>

      {/* Progress Bar */}
      {processing.status === 'processing' && (
        <div className="mb-4">
          <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden shadow-inner">
            <div
              className="bg-gradient-to-r from-blue-500 via-blue-600 to-blue-700 h-3 rounded-full transition-all duration-500 ease-out relative"
              style={{ width: `${processing.progress}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shimmer"></div>
            </div>
          </div>
        </div>
      )}

      {/* Status Message */}
      <div className="bg-white border border-gray-200 rounded-lg p-3 mb-3">
        <p className="text-sm text-gray-700 font-medium">
          {processing.message}
        </p>
        {processing.status === 'processing' && (
          <p className="text-xs text-gray-500 mt-1">
            Please wait while we process your video...
          </p>
        )}
      </div>

      {/* Processing Stages Indicator */}
      {processing.status === 'processing' && (
        <div className="space-y-2 mt-4 pt-4 border-t border-gray-200">
          <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3">
            Processing Pipeline
          </p>
          
          {/* Stage 1: Metadata */}
          <div className="flex items-center gap-3">
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
              processing.progress >= 10 
                ? 'bg-blue-500 border-blue-500 text-white' 
                : 'bg-gray-100 border-gray-300 text-gray-400'
            }`}>
              {processing.progress >= 30 ? '✓' : '1'}
            </div>
            <div className="flex-1">
              <p className={`text-sm font-medium ${processing.progress >= 10 ? 'text-gray-900' : 'text-gray-500'}`}>
                Metadata Extraction
              </p>
              <p className="text-xs text-gray-500">Analyzing video properties</p>
            </div>
          </div>

          {/* Stage 2: Content Analysis */}
          <div className="flex items-center gap-3">
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
              processing.progress >= 40 
                ? 'bg-blue-500 border-blue-500 text-white' 
                : 'bg-gray-100 border-gray-300 text-gray-400'
            }`}>
              {processing.progress >= 80 ? '✓' : '2'}
            </div>
            <div className="flex-1">
              <p className={`text-sm font-medium ${processing.progress >= 40 ? 'text-gray-900' : 'text-gray-500'}`}>
                Content Analysis
              </p>
              <p className="text-xs text-gray-500">
                {processing.progress >= 40 && processing.progress < 80 
                  ? 'Scanning for sensitive content...' 
                  : 'AI-powered safety check'}
              </p>
            </div>
            {processing.progress >= 40 && processing.progress < 80 && (
              <div className="flex-shrink-0">
                <svg className="animate-spin h-4 w-4 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
            )}
          </div>

          {/* Stage 3: Finalization */}
          <div className="flex items-center gap-3">
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all ${
              processing.progress >= 80 
                ? 'bg-blue-500 border-blue-500 text-white' 
                : 'bg-gray-100 border-gray-300 text-gray-400'
            }`}>
              {processing.progress === 100 ? '✓' : '3'}
            </div>
            <div className="flex-1">
              <p className={`text-sm font-medium ${processing.progress >= 80 ? 'text-gray-900' : 'text-gray-500'}`}>
                Finalization
              </p>
              <p className="text-xs text-gray-500">Preparing for streaming</p>
            </div>
            {processing.progress >= 80 && processing.progress < 100 && (
              <div className="flex-shrink-0">
                <svg className="animate-spin h-4 w-4 text-blue-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Content Safety Analysis Results (if completed) */}
      {processing.status === 'completed' && video.sensitivityScore !== undefined && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start justify-between mb-2">
              <div>
                <p className="text-sm font-semibold text-gray-900 mb-1">
                  🛡️ Content Safety Analysis
                </p>
                <p className="text-xs text-gray-600">
                  Automated AI-powered content review
                </p>
              </div>
              <div className={`px-3 py-1.5 rounded-full text-sm font-bold ${
                video.sensitivityStatus === 'safe' 
                  ? 'bg-green-500 text-white' 
                  : 'bg-yellow-500 text-white'
              }`}>
                {video.sensitivityStatus === 'safe' ? '✓ SAFE' : '⚠ FLAGGED'}
              </div>
            </div>
            
            <div className="mt-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-gray-600">Safety Score</span>
                <span className="text-sm font-bold text-gray-900">
                  {100 - (video.sensitivityScore || 0)}/100
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                <div
                  className={`h-2 rounded-full transition-all ${
                    video.sensitivityStatus === 'safe'
                      ? 'bg-gradient-to-r from-green-400 to-green-600'
                      : 'bg-gradient-to-r from-yellow-400 to-yellow-600'
                  }`}
                  style={{ width: `${100 - (video.sensitivityScore || 0)}%` }}
                ></div>
              </div>
            </div>

            {video.flagReason && (
              <div className="mt-3 pt-3 border-t border-green-200">
                <p className="text-xs text-gray-700">
                  <span className="font-semibold">Note:</span> {video.flagReason}
                </p>
              </div>
            )}

            {video.sensitivityStatus === 'safe' && (
              <div className="mt-3 pt-3 border-t border-green-200">
                <div className="flex items-center gap-2 text-xs text-gray-600">
                  <span className="text-green-600">✓</span> No sensitive content detected
                  <span className="text-green-600">✓</span> Safe for all audiences
                  <span className="text-green-600">✓</span> Ready to publish
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ProcessingStatus;
