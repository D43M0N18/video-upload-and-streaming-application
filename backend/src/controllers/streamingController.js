/**
 * Streaming Controller
 * Handles video streaming with HTTP range request support
 */

import fs from 'fs';
import path from 'path';
import Video from '../models/Video.js';
import { videoExists } from '../services/storageService.js';
import logger from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';

/**
 * Stream video with range request support
 * GET /api/stream/:id
 */
export const streamVideo = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user?.userId;
  const userRole = req.user?.role;

  // Get video from database
  const video = await Video.findById(id);

  if (!video) {
    return res.status(404).json({
      success: false,
      message: 'Video not found'
    });
  }

  // Check if user has access (owner or admin, or flagged videos only for authorized users)
  if (userId && video.userId.toString() !== userId && userRole !== 'admin') {
    // For non-owners, check if video is safe to view
    if (video.sensitivityStatus === 'flagged' && userRole !== 'editor' && userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: This video has been flagged'
      });
    }
  }

  // Check if video processing is complete
  if (video.status !== 'completed') {
    return res.status(400).json({
      success: false,
      message: `Video is not ready for streaming. Current status: ${video.status}`
    });
  }

  // Check if file exists
  const fileExists = await videoExists(video.filePath);
  if (!fileExists) {
    logger.error(`Video file not found: ${video.filePath}`);
    return res.status(404).json({
      success: false,
      message: 'Video file not found on server'
    });
  }

  // Get file stats
  const stat = fs.statSync(video.filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  // Increment view count (async, don't wait)
  if (userId) {
    video.incrementViews().catch(error => {
      logger.error('Failed to increment view count:', error);
    });
  }

  if (range) {
    // Parse range header
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunksize = (end - start) + 1;

    // Create read stream for requested range
    const file = fs.createReadStream(video.filePath, { start, end });

    // Set appropriate headers for range request
    const head = {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': 'video/mp4'
    };

    res.writeHead(206, head);
    file.pipe(res);

    logger.info(`Streaming video ${id} (range: ${start}-${end})`);
  } else {
    // No range request - stream entire file
    const head = {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes'
    };

    res.writeHead(200, head);
    fs.createReadStream(video.filePath).pipe(res);

    logger.info(`Streaming entire video ${id}`);
  }
});

/**
 * Download video
 * GET /api/stream/:id/download
 */
export const downloadVideo = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;
  const userRole = req.user.role;

  const video = await Video.findById(id);

  if (!video) {
    return res.status(404).json({
      success: false,
      message: 'Video not found'
    });
  }

  // Check ownership or admin access
  if (video.userId.toString() !== userId && userRole !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  // Check if video is ready
  if (video.status !== 'completed') {
    return res.status(400).json({
      success: false,
      message: `Video is not ready for download. Current status: ${video.status}`
    });
  }

  // Check if file exists
  const fileExists = await videoExists(video.filePath);
  if (!fileExists) {
    return res.status(404).json({
      success: false,
      message: 'Video file not found on server'
    });
  }

  // Set download headers
  const filename = video.filename;
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Type', 'video/mp4');

  // Stream file for download
  const fileStream = fs.createReadStream(video.filePath);
  fileStream.pipe(res);

  logger.info(`Video downloaded: ${id} by user ${userId}`);
});

/**
 * Get video thumbnail (placeholder - can be enhanced with actual thumbnail generation)
 * GET /api/stream/:id/thumbnail
 */
export const getVideoThumbnail = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const video = await Video.findById(id);

  if (!video) {
    return res.status(404).json({
      success: false,
      message: 'Video not found'
    });
  }

  // TODO: Implement actual thumbnail generation using FFmpeg
  // For now, return a placeholder response
  res.status(501).json({
    success: false,
    message: 'Thumbnail generation not yet implemented'
  });
});

export default {
  streamVideo,
  downloadVideo,
  getVideoThumbnail
};
