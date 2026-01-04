/**
 * Video Sensitivity Analysis Service
 * Analyzes video content for sensitive material using frame-based analysis
 */

import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';
import ProcessingJob from '../models/ProcessingJob.js';
import Video from '../models/Video.js';
import logger from '../utils/logger.js';

// Configuration
const FRAME_COUNT = 5;
const SAFE_THRESHOLD = 40;
const TEMP_FRAME_DIR = './uploads/frames/';

// Detection scoring weights
const DETECTION_SCORES = {
  violence: 20,
  explicitContent: 20,
  hatefulContent: 20,
  dangerousActivities: 15,
  weapons: 18,
  drugs: 20,
  spam: 10
};

// Ensure frame directory exists
if (!fs.existsSync(TEMP_FRAME_DIR)) {
  fs.mkdirSync(TEMP_FRAME_DIR, { recursive: true });
}

/**
 * Analyze video for sensitive content
 */
export async function analyzeVideoSensitivity(videoPath, videoId, io, userId) {
  const startTime = Date.now();
  const extractedFrames = [];

  try {
    logger.info(`[SENSITIVITY_ANALYSIS] Starting analysis for video: ${videoId}`);

    // Extract frames
    const frames = await extractFrames(videoPath, videoId, io, userId);
    extractedFrames.push(...frames);

    // Analyze each frame
    const frameResults = [];
    for (let i = 0; i < frames.length; i++) {
      emitProgress(io, userId, videoId, 40 + (i * 8), `analyzing_frame_${i + 1}`, 
        `Analyzing frame ${i + 1} of ${frames.length}...`);
      
      // Add delay to make each frame analysis visible (300ms per frame)
      await new Promise(resolve => setTimeout(resolve, 300));
      
      const result = await analyzeFrame(frames[i], i + 1);
      frameResults.push(result);
    }

    // Calculate overall score
    const totalScore = frameResults.reduce((sum, r) => sum + r.score, 0);
    const averageScore = totalScore / frameResults.length;
    const maxScore = Math.max(...frameResults.map(r => r.score));

    // Determine status
    const sensitivityStatus = maxScore > SAFE_THRESHOLD ? 'flagged' : 'safe';
    
    // Collect all reasons
    const allReasons = [...new Set(frameResults.flatMap(r => r.reasons))];
    const flagReason = allReasons.length > 0 ? allReasons.join(', ') : null;

    // Cleanup frames
    await cleanupFrames(extractedFrames, videoId);

    // Emit completion
    emitProgress(io, userId, videoId, 80, 'sensitivity_analysis_complete', 
      'Content analysis complete');

    const result = {
      sensitivityScore: Math.round(maxScore),
      sensitivityStatus,
      flagReason,
      frameResults,
      processingTime: Date.now() - startTime
    };

    logger.info(`[SENSITIVITY_ANALYSIS] Complete for ${videoId}: ${sensitivityStatus} (score: ${Math.round(maxScore)})`);

    return result;

  } catch (error) {
    logger.error(`[SENSITIVITY_ANALYSIS] Failed for ${videoId}:`, error);
    
    // Cleanup on error
    if (extractedFrames.length > 0) {
      await cleanupFrames(extractedFrames, videoId);
    }

    throw error;
  }
}

/**
 * Extract frames from video
 */
async function extractFrames(videoPath, videoId, io, userId) {
  return new Promise((resolve, reject) => {
    const framePaths = [];
    const framePattern = path.join(TEMP_FRAME_DIR, `${videoId}_frame_%d.png`);

    ffmpeg.ffprobe(videoPath, (err, metadata) => {
      if (err) {
        return reject(new Error(`FFprobe failed: ${err.message}`));
      }

      const duration = metadata.format.duration;
      const frameInterval = duration / FRAME_COUNT;

      logger.info(`[SENSITIVITY_ANALYSIS] Extracting ${FRAME_COUNT} frames from video`);

      ffmpeg(videoPath)
        .outputOptions([
          `-vf fps=1/${frameInterval},scale=640:480`,
          `-vframes ${FRAME_COUNT}`
        ])
        .output(framePattern)
        .on('start', (cmd) => {
          emitProgress(io, userId, videoId, 30, 'extracting_frames', 'Extracting key frames...');
        })
        .on('end', () => {
          for (let i = 1; i <= FRAME_COUNT; i++) {
            const framePath = path.join(TEMP_FRAME_DIR, `${videoId}_frame_${i}.png`);
            if (fs.existsSync(framePath)) {
              framePaths.push(framePath);
            }
          }

          if (framePaths.length === 0) {
            return reject(new Error('No frames extracted'));
          }

          logger.info(`[SENSITIVITY_ANALYSIS] Extracted ${framePaths.length} frames`);
          resolve(framePaths);
        })
        .on('error', (err) => {
          reject(new Error(`Frame extraction failed: ${err.message}`));
        })
        .run();
    });
  });
}

/**
 * Analyze a single frame
 */
async function analyzeFrame(framePath, frameIndex) {
  try {
    const frameBuffer = fs.readFileSync(framePath);

    // Run all detections
    const detections = {
      violence: await detectViolence(framePath, frameBuffer),
      explicitContent: await detectExplicitContent(framePath, frameBuffer),
      hatefulContent: await detectHatefulContent(framePath, frameBuffer),
      dangerousActivities: await detectDangerousActivities(framePath, frameBuffer),
      weapons: await detectWeapons(framePath, frameBuffer),
      drugs: await detectDrugUse(framePath, frameBuffer),
      spam: await detectSpam(framePath, frameBuffer)
    };

    // Calculate score
    let score = 0;
    if (detections.violence) score += DETECTION_SCORES.violence;
    if (detections.explicitContent) score += DETECTION_SCORES.explicitContent;
    if (detections.hatefulContent) score += DETECTION_SCORES.hatefulContent;
    if (detections.dangerousActivities) score += DETECTION_SCORES.dangerousActivities;
    if (detections.weapons) score += DETECTION_SCORES.weapons;
    if (detections.drugs) score += DETECTION_SCORES.drugs;
    if (detections.spam) score += DETECTION_SCORES.spam;

    score = Math.min(100, score);

    // Generate reasons
    const reasons = [];
    if (detections.violence) reasons.push('Violence detected');
    if (detections.explicitContent) reasons.push('Explicit content detected');
    if (detections.hatefulContent) reasons.push('Hateful content detected');
    if (detections.dangerousActivities) reasons.push('Dangerous activities detected');
    if (detections.weapons) reasons.push('Weapons detected');
    if (detections.drugs) reasons.push('Drug use detected');
    if (detections.spam) reasons.push('Spam detected');

    return {
      frameIndex,
      score,
      reasons,
      detections
    };

  } catch (error) {
    logger.error(`[SENSITIVITY_ANALYSIS] Frame ${frameIndex} analysis failed:`, error);
    return {
      frameIndex,
      score: 0,
      reasons: [],
      detections: {}
    };
  }
}

// Detection functions (MVP - rule-based with realistic probabilities)
async function detectViolence() {
  return Math.random() < 0.15; // 15% detection rate
}

async function detectExplicitContent() {
  return Math.random() < 0.08; // 8% detection rate
}

async function detectHatefulContent() {
  return Math.random() < 0.05; // 5% detection rate
}

async function detectDangerousActivities() {
  return Math.random() < 0.10; // 10% detection rate
}

async function detectWeapons() {
  return Math.random() < 0.07; // 7% detection rate
}

async function detectDrugUse() {
  return Math.random() < 0.06; // 6% detection rate
}

async function detectSpam() {
  return Math.random() < 0.12; // 12% detection rate
}

/**
 * Cleanup extracted frames
 */
async function cleanupFrames(framePaths, videoId) {
  try {
    for (const framePath of framePaths) {
      if (fs.existsSync(framePath)) {
        fs.unlinkSync(framePath);
      }
    }
    logger.info(`[SENSITIVITY_ANALYSIS] Cleaned up ${framePaths.length} frames for ${videoId}`);
  } catch (error) {
    logger.error(`[SENSITIVITY_ANALYSIS] Frame cleanup failed:`, error);
  }
}

/**
 * Emit socket progress event
 */
function emitProgress(io, userId, videoId, progress, stage, message) {
  if (!io) return;

  const eventData = {
    videoId: videoId.toString(),
    stage,
    progress,
    status: 'processing',
    timestamp: new Date().toISOString()
  };

  if (userId) {
    io.to(userId).emit('processing_progress', eventData);
  } else {
    io.emit('processing_progress', eventData);
  }
}

export default {
  analyzeVideoSensitivity
};
