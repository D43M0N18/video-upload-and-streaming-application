/**
 * Video Routes
 * Handles video upload, retrieval, update, and deletion
 */

import express from 'express';
import upload, { handleMulterError } from '../config/multer.js';
import authenticateToken, { optionalAuth } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import {
  uploadVideo,
  getUserVideos,
  getVideoById,
  updateVideo,
  deleteVideoById,
  getVideoStatus,
  getVideoStats,
  streamVideo
} from '../controllers/videoController.js';
import {
  videoUploadValidation,
  videoUpdateValidation,
  videoIdValidation,
  paginationValidation,
  videoFilterValidation,
  validate
} from '../utils/validators.js';

const router = express.Router();

/**
 * @route   GET /api/videos/stats
 * @desc    Get video statistics for authenticated user (must be before /:id route)
 * @access  Private
 */
router.get('/stats', authenticateToken, getVideoStats);

/**
 * @route   GET /api/videos
 * @desc    Get all videos (public - for browsing)
 * @access  Public
 */
router.get(
  '/',
  paginationValidation,
  videoFilterValidation,
  validate,
  getUserVideos
);

/**
 * @route   GET /api/videos/:id
 * @desc    Get single video by ID (public for completed videos, requires auth for owner/admin)
 * @access  Public/Private (optional auth)
 */
router.get(
  '/:id',
  optionalAuth,
  videoIdValidation,
  validate,
  getVideoById
);

/**
 * @route   GET /api/videos/:id/stream
 * @desc    Stream video with range request support
 * @access  Public (for playback)
 */
router.get(
  '/:id/stream',
  streamVideo
);

// All routes below require authentication
router.use(authenticateToken);

/**
 * @route   POST /api/videos/upload
 * @desc    Upload new video
 * @access  Private (Editor, Admin)
 */
router.post(
  '/upload',
  authorize('editor', 'admin'),
  upload.single('video'),
  handleMulterError,
  videoUploadValidation,
  validate,
  uploadVideo
);

/**
 * @route   GET /api/videos/:id/status
 * @desc    Get video processing status
 * @access  Private
 */
router.get(
  '/:id/status',
  videoIdValidation,
  validate,
  getVideoStatus
);

/**
 * @route   PUT /api/videos/:id
 * @desc    Update video metadata
 * @access  Private
 */
router.put(
  '/:id',
  videoUpdateValidation,
  validate,
  updateVideo
);

/**
 * @route   DELETE /api/videos/:id
 * @desc    Delete video
 * @access  Private
 */
router.delete(
  '/:id',
  videoIdValidation,
  validate,
  deleteVideoById
);

export default router;
