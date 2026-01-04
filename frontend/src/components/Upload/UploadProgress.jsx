import { useEffect, useState } from 'react';
import socketService from '../../services/socket';

const UploadProgress = ({ progress, video }) => {
  const [processingStage, setProcessingStage] = useState('uploading');
  const [processingProgress, setProcessingProgress] = useState(0);

  useEffect(() => {
    if (!video) {
      console.log('⚠️ No video object yet, skipping socket setup');
      return;
    }

    const videoIdToMatch = video._id || video.id;
    console.log('📹 UploadProgress: Setting up listeners for video:', videoIdToMatch);
    console.log('📹 Video object:', video);

    // Listen for processing updates
    const handleProcessingProgress = (data) => {
      console.log('📊 Processing progress received:', data);
      console.log('📊 Comparing:', data.videoId, 'with', videoIdToMatch);
      
      // Convert both to strings for comparison
      const eventVideoId = data.videoId?.toString();
      const currentVideoId = videoIdToMatch?.toString();
      
      if (eventVideoId === currentVideoId) {
        console.log('✅ Match! Updating stage:', data.stage, 'Progress:', data.progress);
        setProcessingStage(data.stage || 'processing');
        setProcessingProgress(data.progress || 0);
      } else {
        console.log('⚠️ No match. Event:', eventVideoId, 'Current:', currentVideoId);
      }
    };

    const handleProcessingStart = (data) => {
      console.log('🚀 Processing started:', data);
      const eventVideoId = data.videoId?.toString();
      const currentVideoId = videoIdToMatch?.toString();
      
      if (eventVideoId === currentVideoId) {
        console.log('✅ Processing started for our video!');
        setProcessingStage('processing');
        setProcessingProgress(0);
      }
    };

    const handleProcessingComplete = (data) => {
      console.log('✅ Processing complete received:', data);
      const eventVideoId = data.videoId?.toString();
      const currentVideoId = videoIdToMatch?.toString();
      
      if (eventVideoId === currentVideoId) {
        console.log('✅ Processing complete for our video!');
        setProcessingStage('complete');
        setProcessingProgress(100);
      }
    };

    socketService.on('processing_start', handleProcessingStart);
    socketService.on('processing_progress', handleProcessingProgress);
    socketService.on('processing_complete', handleProcessingComplete);

    return () => {
      console.log('🔌 Cleaning up socket listeners');
      socketService.off('processing_start', handleProcessingStart);
      socketService.off('processing_progress', handleProcessingProgress);
      socketService.off('processing_complete', handleProcessingComplete);
    };
  }, [video]);

  const getStageLabel = (stage) => {
    const stages = {
      uploading: 'Uploading file...',
      extracting_metadata: 'Extracting video metadata...',
      metadata_extracted: 'Metadata extracted',
      sensitivity_analysis_start: 'Starting content analysis...',
      extracting_frames: 'Extracting video frames...',
      analyzing_frame_1: 'Analyzing frame 1 of 5...',
      analyzing_frame_2: 'Analyzing frame 2 of 5...',
      analyzing_frame_3: 'Analyzing frame 3 of 5...',
      analyzing_frame_4: 'Analyzing frame 4 of 5...',
      analyzing_frame_5: 'Analyzing frame 5 of 5...',
      sensitivity_analysis_complete: 'Content analysis complete',
      hls_generation_start: 'Preparing video stream...',
      generating_hls: 'Generating HLS stream...',
      hls_generated: 'Stream ready',
      finalizing: 'Finalizing...',
      complete: 'Processing complete!'
    };
    return stages[stage] || stage;
  };

  return (
    <div className="card">
      {/* Debug indicator - remove this later */}
      <div className="bg-green-100 border border-green-400 text-green-700 px-3 py-2 rounded text-sm mb-4">
        ✅ Component Updated - Socket Enabled (v2)
      </div>
      
      <div className="text-center">
        {progress < 100 ? (
          <>
            <div className="text-6xl mb-4">📤</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Uploading Video
            </h2>
            <p className="text-gray-600 mb-6">
              {getStageLabel(processingStage)}
            </p>

            <div className="mb-4">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Upload Progress</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-primary-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="text-6xl mb-4 animate-pulse">
              {processingProgress === 100 ? '✅' : '⚙️'}
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {processingProgress === 100 ? 'Processing Complete!' : 'Processing Video'}
            </h2>
            <p className="text-gray-600 mb-4">
              {getStageLabel(processingStage)}
            </p>

            {/* Processing Progress Bar */}
            <div className="mb-6">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Processing Progress</span>
                <span>{processingProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-green-600 h-3 rounded-full transition-all duration-500"
                  style={{ width: `${processingProgress}%` }}
                ></div>
              </div>
            </div>

            {video && (
              <div className="bg-primary-50 rounded-lg p-4 mb-4">
                <p className="font-medium text-gray-900">{video.title}</p>
                <p className="text-sm text-gray-600 mt-1">
                  {processingProgress === 100 
                    ? 'Your video is ready to view!' 
                    : 'Processing will continue. You\'ll receive real-time updates.'}
                </p>
              </div>
            )}
            <p className="text-sm text-gray-500">
              Redirecting to dashboard...
            </p>
          </>
        )}
      </div>
    </div>
  );
};

export default UploadProgress;
