/**
 * Storage Service
 * Handles video file storage operations (local and future S3 support)
 */

import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STORAGE_PATH = process.env.STORAGE_PATH || path.join(__dirname, '../../uploads/videos');
const STORAGE_TYPE = process.env.STORAGE_TYPE || 'local';

/**
 * Initialize storage directory
 */
const initializeStorage = async () => {
  try {
    await fs.mkdir(STORAGE_PATH, { recursive: true });
    logger.info(`Storage initialized at: ${STORAGE_PATH}`);
  } catch (error) {
    logger.error('Failed to initialize storage:', error);
    throw error;
  }
};

/**
 * Save video file
 * @param {Object} file - Multer file object
 * @returns {Object} File information
 */
export const saveVideo = async (file) => {
  try {
    if (STORAGE_TYPE === 'local') {
      // File is already saved by Multer
      const fileInfo = {
        filename: file.filename,
        filePath: file.path,
        fileSize: file.size,
        mimeType: file.mimetype,
        originalName: file.originalname
      };

      logger.info(`Video saved locally: ${file.filename}`);
      return fileInfo;
    }

    // Future: S3 upload implementation
    if (STORAGE_TYPE === 's3') {
      throw new Error('S3 storage not yet implemented');
    }

    throw new Error(`Unsupported storage type: ${STORAGE_TYPE}`);
  } catch (error) {
    logger.error('Error saving video:', error);
    throw error;
  }
};

/**
 * Delete video file
 * @param {String} filePath - Path to the video file
 * @returns {Boolean} Success status
 */
export const deleteVideo = async (filePath) => {
  try {
    if (STORAGE_TYPE === 'local') {
      await fs.unlink(filePath);
      logger.info(`Video deleted: ${filePath}`);
      return true;
    }

    // Future: S3 delete implementation
    if (STORAGE_TYPE === 's3') {
      throw new Error('S3 storage not yet implemented');
    }

    throw new Error(`Unsupported storage type: ${STORAGE_TYPE}`);
  } catch (error) {
    if (error.code === 'ENOENT') {
      logger.warn(`File not found for deletion: ${filePath}`);
      return false;
    }
    logger.error('Error deleting video:', error);
    throw error;
  }
};

/**
 * Get video file path
 * @param {String} videoId - Video ID or filename
 * @returns {String} Full file path
 */
export const getVideoPath = (filename) => {
  if (STORAGE_TYPE === 'local') {
    return path.join(STORAGE_PATH, filename);
  }

  // Future: S3 URL generation
  if (STORAGE_TYPE === 's3') {
    throw new Error('S3 storage not yet implemented');
  }

  throw new Error(`Unsupported storage type: ${STORAGE_TYPE}`);
};

/**
 * Check if video file exists
 * @param {String} filePath - Path to the video file
 * @returns {Boolean} Existence status
 */
export const videoExists = async (filePath) => {
  try {
    if (STORAGE_TYPE === 'local') {
      await fs.access(filePath);
      return true;
    }

    // Future: S3 existence check
    if (STORAGE_TYPE === 's3') {
      throw new Error('S3 storage not yet implemented');
    }

    return false;
  } catch (error) {
    return false;
  }
};

/**
 * Get video file size
 * @param {String} filePath - Path to the video file
 * @returns {Number} File size in bytes
 */
export const getVideoSize = async (filePath) => {
  try {
    if (STORAGE_TYPE === 'local') {
      const stats = await fs.stat(filePath);
      return stats.size;
    }

    // Future: S3 file size retrieval
    if (STORAGE_TYPE === 's3') {
      throw new Error('S3 storage not yet implemented');
    }

    throw new Error(`Unsupported storage type: ${STORAGE_TYPE}`);
  } catch (error) {
    logger.error('Error getting video size:', error);
    throw error;
  }
};

/**
 * Get storage statistics
 * @returns {Object} Storage statistics
 */
export const getStorageStats = async () => {
  try {
    if (STORAGE_TYPE === 'local') {
      const files = await fs.readdir(STORAGE_PATH);
      let totalSize = 0;

      for (const file of files) {
        const filePath = path.join(STORAGE_PATH, file);
        const stats = await fs.stat(filePath);
        if (stats.isFile()) {
          totalSize += stats.size;
        }
      }

      return {
        type: 'local',
        path: STORAGE_PATH,
        fileCount: files.length,
        totalSize: totalSize,
        totalSizeMB: (totalSize / 1024 / 1024).toFixed(2)
      };
    }

    throw new Error(`Unsupported storage type: ${STORAGE_TYPE}`);
  } catch (error) {
    logger.error('Error getting storage stats:', error);
    throw error;
  }
};

// Initialize storage on module load
initializeStorage();

export default {
  saveVideo,
  deleteVideo,
  getVideoPath,
  videoExists,
  getVideoSize,
  getStorageStats
};
