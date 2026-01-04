/**
 * Streaming Routes
 * Handles video streaming and download
 */

import express from 'express';
import { optionalAuth } from '../middleware/auth.js';
import {
  streamVideo,
  downloadVideo,
  getVideoThumbnail
} from '../controllers/streamingController.js';
import { videoIdValidation, validate } from '../utils/validators.js';

const router = express.Router();

/**
 * @route   GET /api/stream/:id
 * @desc    Stream video with range request support
 * @access  Public (with optional auth for access control)
 */
router.get(
  '/:id',
  optionalAuth,
  videoIdValidation,
  validate,
  streamVideo
);

/**
 * @route   GET /api/stream/:id/download
 * @desc    Download video file
 * @access  Private
 */
router.get(
  '/:id/download',
  videoIdValidation,
  validate,
  downloadVideo
);

/**
 * @route   GET /api/stream/:id/thumbnail
 * @desc    Get video thumbnail
 * @access  Public
 */
router.get(
  '/:id/thumbnail',
  optionalAuth,
  videoIdValidation,
  validate,
  getVideoThumbnail
);

export default router;
