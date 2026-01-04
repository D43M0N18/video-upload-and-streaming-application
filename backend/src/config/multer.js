/**
 * Multer Configuration for Video File Uploads
 * Handles file storage, validation, and size limits
 */

import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure uploads directory exists
const uploadDir = process.env.STORAGE_PATH || path.join(__dirname, '../../uploads/videos');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  logger.info(`Created uploads directory: ${uploadDir}`);
}

// Configure storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename: timestamp-userId-originalname
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
    const userId = req.user?.userId || 'anonymous';
    const extension = path.extname(file.originalname);
    const basename = path.basename(file.originalname, extension);
    const sanitizedBasename = basename.replace(/[^a-zA-Z0-9]/g, '_');
    
    const filename = `${uniqueSuffix}-${userId}-${sanitizedBasename}${extension}`;
    cb(null, filename);
  }
});

// File filter - accept only video files
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'video/mp4',
    'video/x-matroska', // mkv
    'video/x-msvideo',  // avi
    'video/quicktime',  // mov
    'video/webm',
    'video/x-flv'
  ];

  const allowedExtensions = process.env.ALLOWED_VIDEO_TYPES?.split(',') || 
    ['mp4', 'mkv', 'avi', 'mov', 'webm', 'flv'];
  
  const fileExtension = path.extname(file.originalname).toLowerCase().slice(1);

  if (allowedMimeTypes.includes(file.mimetype) || allowedExtensions.includes(fileExtension)) {
    logger.info(`Accepting file: ${file.originalname} (${file.mimetype})`);
    cb(null, true);
  } else {
    logger.warn(`Rejected file: ${file.originalname} (${file.mimetype})`);
    cb(new Error(`Invalid file type. Allowed types: ${allowedExtensions.join(', ')}`), false);
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 524288000, // 500MB default
    files: 1 // Allow only one file per upload
  }
});

/**
 * Multer error handler middleware
 */
export const handleMulterError = (error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: `File too large. Maximum size is ${(parseInt(process.env.MAX_FILE_SIZE) || 524288000) / 1024 / 1024}MB`
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        message: 'Too many files. Only one file allowed per upload'
      });
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unexpected field name. Use "video" as the field name'
      });
    }
  }
  
  if (error) {
    logger.error('Multer error:', error);
    return res.status(400).json({
      success: false,
      message: error.message || 'File upload failed'
    });
  }
  
  next();
};

export default upload;
export { uploadDir };
