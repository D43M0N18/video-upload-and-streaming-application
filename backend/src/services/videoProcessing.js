/**
 * Video Processing Service
 * Orchestrates the complete video processing pipeline
 */

import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import logger from '../utils/logger.js';
import Video from '../models/Video.js';
import ProcessingJob from '../models/ProcessingJob.js';
import { analyzeVideoSensitivity } from './sensitivityAnalysis.js';
import { emitToUser, getIO } from '../config/socket.js';

/**
 * Extract video metadata using FFprobe
 * @param {String} videoPath - Path to video file
 * @returns {Promise<Object>} Video metadata
 */
const getVideoMetadata = (videoPath) => {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(videoPath, (err, metadata) => {
      if (err) {
        logger.error('FFprobe error:', err);
        return reject(err);
      }

      try {
        const videoStream = metadata.streams.find(s => s.codec_type === 'video');
        
        if (!videoStream) {
          return reject(new Error('No video stream found'));
        }

        // Parse frame rate
        let frameRate = 0;
        if (videoStream.r_frame_rate) {
          const [num, den] = videoStream.r_frame_rate.split('/').map(Number);
          frameRate = den > 0 ? num / den : 0;
        }

        const result = {
          duration: metadata.format.duration || 0,
          codec: videoStream.codec_name || 'unknown',
          resolution: `${videoStream.width}x${videoStream.height}`,
          width: videoStream.width || 0,
          height: videoStream.height || 0,
          bitrate: parseInt(metadata.format.bit_rate) || 0,
          frameRate: Math.round(frameRate),
          aspectRatio: videoStream.display_aspect_ratio || '16:9',
          size: metadata.format.size || 0
        };

        resolve(result);
      } catch (parseError) {
        logger.error('Metadata parsing error:', parseError);
        reject(parseError);
      }
    });
  });
};

/**
 * Generate HLS stream from video
 * @param {String} videoPath - Path to original video file
 * @param {String} videoId - Video document ID
 * @returns {Promise<Object>} HLS generation result
 */
const generateHLS = (videoPath, videoId) => {
  return new Promise((resolve, reject) => {
    const hlsOutputDir = `./uploads/hls/${videoId}`;
    const hlsOutputPath = `${hlsOutputDir}/master.m3u8`;

    // Create HLS directory
    if (!fs.existsSync(hlsOutputDir)) {
      fs.mkdirSync(hlsOutputDir, { recursive: true });
    }

    logger.info(`Generating HLS stream for video ${videoId}`);

    ffmpeg(videoPath)
      .outputOptions([
        '-codec: copy',
        '-start_number 0',
        '-hls_time 10',
        '-hls_list_size 0',
        '-f hls'
      ])
      .output(hlsOutputPath)
      .on('start', (cmd) => {
        logger.info(`FFmpeg command: ${cmd}`);
      })
      .on('progress', (progress) => {
        if (progress.percent) {
          logger.info(`HLS generation progress: ${Math.round(progress.percent)}%`);
        }
      })
      .on('end', () => {
        logger.info(`HLS generation complete for video ${videoId}`);
        resolve({
          hlsPath: hlsOutputPath,
          hlsDir: hlsOutputDir
        });
      })
      .on('error', (err) => {
        logger.error(`HLS generation failed for video ${videoId}:`, err);
        reject(new Error(`HLS generation failed: ${err.message}`));
      })
      .run();
  });
};

/**
 * Process uploaded video
 * @param {String} videoPath - Path to uploaded video
 * @param {String} videoId - Video document ID
 * @param {String} userId - User ID
 * @returns {Object} Processing result
 */
export const processVideo = async (videoPath, videoId, userId) => {
  let video;
  let processingJob;

  try {
    logger.info(`Starting video processing for video ${videoId}`);

    // Get video document
    video = await Video.findById(videoId);
    if (!video) {
      throw new Error('Video not found');
    }

    // Create main processing job
    processingJob = await ProcessingJob.create({
      videoId,
      userId,
      processingType: 'full_pipeline',
      status: 'processing'
    });

    // Emit processing start event
    emitToUser(userId, 'processing_start', {
      videoId: videoId.toString(), // Ensure it's a string
      jobId: processingJob._id.toString(),
      message: 'Video processing started',
      timestamp: new Date().toISOString()
    });

    // Step 1: Extract metadata (10% - 30%)
    await processingJob.updateProgress(10, 'extracting_metadata');
    logger.info(`Extracting metadata for video ${videoId}`);
    
    // Add delay to make processing visible (minimum 1 second)
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const metadata = await getVideoMetadata(videoPath);
    logger.info(`Metadata extracted:`, metadata);

    // Update video with metadata
    await video.updateStatus('processing', {
      duration: metadata.duration,
      metadata: {
        codec: metadata.codec,
        resolution: metadata.resolution,
        bitrate: metadata.bitrate,
        frameRate: metadata.frameRate,
        aspectRatio: metadata.aspectRatio
      }
    });

    await processingJob.updateProgress(30, 'metadata_extracted');
    
    // Add delay between stages
    await new Promise(resolve => setTimeout(resolve, 500));

    // Step 2: Sensitivity Analysis (30% - 80%)
    await processingJob.updateProgress(40, 'sensitivity_analysis_start');
    logger.info(`Running sensitivity analysis for video ${videoId}`);
    
    // Add delay to make stage visible
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Get Socket.io instance
    const io = getIO();
    
    const sensitivityResult = await analyzeVideoSensitivity(videoPath, videoId, io, userId);
    logger.info(`Sensitivity analysis complete:`, sensitivityResult);

    // Update video with sensitivity results
    await video.updateStatus('processing', {
      sensitivityStatus: sensitivityResult.status,
      sensitivityScore: sensitivityResult.score,
      flagReason: sensitivityResult.flagReason
    });

    await processingJob.updateProgress(80, 'sensitivity_analysis_complete');
    
    // Add delay between stages
    await new Promise(resolve => setTimeout(resolve, 500));

    // Step 3: Generate HLS Stream (80% - 90%)
    await processingJob.updateProgress(85, 'hls_generation_start');
    logger.info(`Generating HLS stream for video ${videoId}`);
    
    // Add delay to make stage visible
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const hlsResult = await generateHLS(videoPath, videoId);
    logger.info(`HLS stream generated:`, hlsResult);

    // Update video with HLS path
    await video.updateStatus('processing', {
      hlsPath: hlsResult.hlsPath
    });

    await processingJob.updateProgress(95, 'hls_generated');
    
    // Add delay between stages
    await new Promise(resolve => setTimeout(resolve, 500));

    // Step 4: Finalization (90% - 100%)
    await processingJob.updateProgress(98, 'finalizing');
    
    // Add final delay
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Mark video as completed
    await video.updateStatus('completed', {
      processedAt: new Date()
    });

    // Complete processing job
    await processingJob.complete({
      duration: metadata.duration,
      sensitivityScore: sensitivityResult.score,
      sensitivityStatus: sensitivityResult.status
    });

    logger.info(`Video processing complete for video ${videoId}`);

    return {
      success: true,
      videoId,
      metadata,
      sensitivityResult,
      message: 'Video processed successfully'
    };

  } catch (error) {
    logger.error(`Video processing failed for video ${videoId}:`, error);

    // Update video status to failed
    if (video) {
      await video.updateStatus('failed').catch(err => {
        logger.error('Failed to update video status:', err);
      });
    }

    // Mark processing job as failed
    if (processingJob) {
      await processingJob.fail(error.message).catch(err => {
        logger.error('Failed to update processing job:', err);
      });
    }

    // Check if we should retry
    if (processingJob && processingJob.retryCount < processingJob.maxRetries) {
      logger.info(`Scheduling retry for video ${videoId} (attempt ${processingJob.retryCount + 1})`);
      
      // Schedule retry (in production, use a job queue like Bull)
      setTimeout(async () => {
        try {
          await processingJob.retry();
          await processVideo(videoPath, videoId, userId);
        } catch (retryError) {
          logger.error('Retry failed:', retryError);
        }
      }, 5000 * (processingJob.retryCount + 1)); // Exponential backoff
    }

    throw error;
  }
};

/**
 * Reprocess failed video
 * @param {String} videoId - Video document ID
 * @returns {Object} Processing result
 */
export const reprocessVideo = async (videoId) => {
  try {
    const video = await Video.findById(videoId);
    
    if (!video) {
      throw new Error('Video not found');
    }

    if (video.status !== 'failed') {
      throw new Error('Only failed videos can be reprocessed');
    }

    logger.info(`Reprocessing video ${videoId}`);

    // Reset video status
    await video.updateStatus('pending', {
      sensitivityStatus: 'pending',
      sensitivityScore: 0,
      flagReason: ''
    });

    // Start processing
    const result = await processVideo(video.filePath, videoId, video.userId.toString());

    return result;
  } catch (error) {
    logger.error(`Reprocessing failed for video ${videoId}:`, error);
    throw error;
  }
};

/**
 * Get processing status for a video
 * @param {String} videoId - Video document ID
 * @returns {Object} Processing status
 */
export const getProcessingStatus = async (videoId) => {
  try {
    const video = await Video.findById(videoId);
    
    if (!video) {
      throw new Error('Video not found');
    }

    const processingJob = await ProcessingJob.findOne({ videoId })
      .sort({ createdAt: -1 })
      .limit(1);

    return {
      videoId,
      videoStatus: video.status,
      sensitivityStatus: video.sensitivityStatus,
      sensitivityScore: video.sensitivityScore,
      processingJob: processingJob ? {
        status: processingJob.status,
        progress: processingJob.progress,
        currentStage: processingJob.currentStage,
        retryCount: processingJob.retryCount,
        errorMessage: processingJob.errorMessage
      } : null
    };
  } catch (error) {
    logger.error('Error getting processing status:', error);
    throw error;
  }
};

export default {
  processVideo,
  reprocessVideo,
  getProcessingStatus
};
