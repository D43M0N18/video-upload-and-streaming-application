/**
 * Video Controller
 * Handles video upload, retrieval, update, and deletion
 */

import mongoose from 'mongoose';
import Video from '../models/Video.js';
import { saveVideo, deleteVideo } from '../services/storageService.js';
import { processVideo, getProcessingStatus } from '../services/videoProcessing.js';
import logger from '../utils/logger.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Upload new video
 * POST /api/videos/upload
 */
export const uploadVideo = asyncHandler(async (req, res) => {
  // Debug logging
  logger.info(`Upload request body: ${JSON.stringify(req.body)}`);
  logger.info(`Upload file present: ${!!req.file}`);
  
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'No video file uploaded'
    });
  }

  const { title, description, tags } = req.body;
  const userId = req.user.userId;
  const tenantId = req.user.tenantId;

  // Save video file info
  const fileInfo = await saveVideo(req.file);

  // Create video document
  const video = await Video.create({
    userId,
    tenantId,
    title,
    description: description || '',
    filename: fileInfo.filename,
    filePath: fileInfo.filePath,
    fileSize: fileInfo.fileSize,
    tags: tags || [],
    status: 'pending'
  });

  logger.info(`Video uploaded: ${video._id} by user ${userId}`);

  // Start async processing (don't wait for completion)
  processVideo(fileInfo.filePath, video._id.toString(), userId).catch(error => {
    logger.error(`Background processing failed for video ${video._id}:`, error);
  });

  res.status(201).json({
    success: true,
    message: 'Video uploaded successfully. Processing started.',
    data: {
      video: {
        id: video._id,
        title: video.title,
        description: video.description,
        filename: video.filename,
        fileSize: video.fileSize,
        status: video.status,
        uploadedAt: video.uploadedAt
      }
    }
  });
});

/**
 * Get all videos for authenticated user or all public videos for guests
 * GET /api/videos
 */
export const getUserVideos = asyncHandler(async (req, res) => {
  const userId = req.user?.userId;
  const tenantId = req.user?.tenantId;
  const { status, sensitivityStatus, search, page = 1, limit = 20, sortBy = 'uploadedAt', order = 'desc' } = req.query;

  // Build filter
  const filter = {};
  
  // If authenticated, show user's videos; otherwise show all completed videos
  if (userId && tenantId) {
    filter.userId = userId;
    filter.tenantId = tenantId;
  } else {
    // For guests, only show completed videos
    filter.status = 'completed';
  }
  
  if (status && userId) filter.status = status;
  if (sensitivityStatus) filter.sensitivityStatus = sensitivityStatus;
  if (search) {
    filter.$text = { $search: search };
  }

  // Build sort
  const sort = {};
  sort[sortBy] = order === 'asc' ? 1 : -1;

  // Pagination
  const skip = (parseInt(page) - 1) * parseInt(limit);

  // Execute query
  const videos = await Video.find(filter)
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit))
    .select('-__v');

  const total = await Video.countDocuments(filter);

  res.status(200).json({
    success: true,
    data: {
      videos,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    }
  });
});

/**
 * Get single video by ID
 * GET /api/videos/:id
 */
export const getVideoById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user?.userId;
  const userRole = req.user?.role;
  const tenantId = req.user?.tenantId;

  const video = await Video.findById(id).populate('userId', 'firstName lastName email');

  if (!video) {
    return res.status(404).json({
      success: false,
      message: 'Video not found'
    });
  }

  // If not authenticated, only allow access to completed videos
  if (!userId) {
    if (video.status !== 'completed') {
      return res.status(403).json({
        success: false,
        message: 'Video is not available for viewing'
      });
    }
  } else {
    // For authenticated users: check ownership or admin access
    const isOwner = video.userId._id.toString() === userId;
    const isAdmin = userRole === 'admin';
    
    if (!isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not own this video'
      });
    }

    // Check tenant isolation only for non-owners and non-admins
    if (!isOwner && !isAdmin && video.tenantId !== tenantId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Cross-tenant access not permitted'
      });
    }
  }

  res.status(200).json({
    success: true,
    data: { video }
  });
});

/**
 * Update video metadata
 * PUT /api/videos/:id
 */
export const updateVideo = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { title, description, tags } = req.body;
  const userId = req.user.userId;

  const video = await Video.findById(id);

  if (!video) {
    return res.status(404).json({
      success: false,
      message: 'Video not found'
    });
  }

  // Check ownership
  if (video.userId.toString() !== userId && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied: You do not own this video'
    });
  }

  // Update allowed fields
  if (title) video.title = title;
  if (description !== undefined) video.description = description;
  if (tags) video.tags = tags;

  await video.save();

  logger.info(`Video updated: ${video._id}`);

  res.status(200).json({
    success: true,
    message: 'Video updated successfully',
    data: { video }
  });
});

/**
 * Delete video
 * DELETE /api/videos/:id
 */
export const deleteVideoById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;

  const video = await Video.findById(id);

  if (!video) {
    return res.status(404).json({
      success: false,
      message: 'Video not found'
    });
  }

  // Check ownership
  if (video.userId.toString() !== userId && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied: You do not own this video'
    });
  }

  // Delete physical file
  await deleteVideo(video.filePath).catch(error => {
    logger.warn(`Failed to delete physical file: ${error.message}`);
  });

  // Delete video document
  await Video.findByIdAndDelete(id);

  logger.info(`Video deleted: ${id}`);

  res.status(200).json({
    success: true,
    message: 'Video deleted successfully'
  });
});

/**
 * Get video processing status
 * GET /api/videos/:id/status
 */
export const getVideoStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;

  const video = await Video.findById(id);

  if (!video) {
    return res.status(404).json({
      success: false,
      message: 'Video not found'
    });
  }

  // Check ownership
  if (video.userId.toString() !== userId && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied'
    });
  }

  const status = await getProcessingStatus(id);

  res.status(200).json({
    success: true,
    data: status
  });
});

/**
 * Get video statistics
 * GET /api/videos/stats
 */
export const getVideoStats = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const tenantId = req.user.tenantId;

  // Convert userId string to ObjectId for proper matching
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const stats = await Video.aggregate([
    { $match: { userId: userObjectId, tenantId } },
    {
      $group: {
        _id: null,
        totalVideos: { $sum: 1 },
        totalViews: { $sum: '$views' },
        totalSize: { $sum: '$fileSize' },
        avgDuration: { $avg: '$duration' },
        statusBreakdown: {
          $push: '$status'
        },
        sensitivityBreakdown: {
          $push: '$sensitivityStatus'
        }
      }
    }
  ]);

  const statusCounts = {};
  const sensitivityCounts = {};

  if (stats.length > 0) {
    stats[0].statusBreakdown.forEach(status => {
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });

    stats[0].sensitivityBreakdown.forEach(status => {
      sensitivityCounts[status] = (sensitivityCounts[status] || 0) + 1;
    });
  }

  res.status(200).json({
    success: true,
    data: {
      totalVideos: stats[0]?.totalVideos || 0,
      totalViews: stats[0]?.totalViews || 0,
      totalSize: stats[0]?.totalSize || 0,
      totalSizeMB: ((stats[0]?.totalSize || 0) / 1024 / 1024).toFixed(2),
      avgDuration: stats[0]?.avgDuration || 0,
      statusBreakdown: statusCounts,
      sensitivityBreakdown: sensitivityCounts
    }
  });
});

/**
 * Stream video with range request support
 * GET /api/videos/:id/stream
 */
export const streamVideo = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Find video
  const video = await Video.findById(id);

  if (!video) {
    return res.status(404).json({
      success: false,
      message: 'Video not found'
    });
  }

  // Check if video is ready for streaming
  if (video.status !== 'completed') {
    return res.status(400).json({
      success: false,
      message: `Video is ${video.status}. Please wait for processing to complete.`
    });
  }

  // Get video file path
  const videoPath = path.resolve(video.filePath);

  // Check if file exists
  if (!fs.existsSync(videoPath)) {
    logger.error(`Video file not found: ${videoPath}`);
    return res.status(404).json({
      success: false,
      message: 'Video file not found on server'
    });
  }

  // Get file stats
  const stat = fs.statSync(videoPath);
  const fileSize = stat.size;
  const range = req.headers.range;

  // Increment view count
  video.views = (video.views || 0) + 1;
  await video.save();

  if (range) {
    // Parse Range header (e.g., "bytes=32768-")
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunksize = (end - start) + 1;
    const file = fs.createReadStream(videoPath, { start, end });

    const head = {
      'Content-Range': `bytes ${start}-${end}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': 'video/mp4',
    };

    res.writeHead(206, head);
    file.pipe(res);
  } else {
    // No range requested, send whole file
    const head = {
      'Content-Length': fileSize,
      'Content-Type': 'video/mp4',
    };

    res.writeHead(200, head);
    fs.createReadStream(videoPath).pipe(res);
  }

  logger.info(`Streaming video ${id} to user`);
});

export default {
  uploadVideo,
  getUserVideos,
  getVideoById,
  updateVideo,
  deleteVideoById,
  getVideoStatus,
  getVideoStats,
  streamVideo
};
