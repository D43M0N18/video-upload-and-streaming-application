/**
 * Processing Job Model
 * Tracks video processing progress and status for real-time updates
 */

import mongoose from 'mongoose';
import { emitToUser } from '../config/socket.js';

const processingJobSchema = new mongoose.Schema({
  videoId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Video',
    required: true,
    index: true
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: ['queued', 'processing', 'completed', 'failed'],
    default: 'queued',
    index: true
  },
  progress: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  processingType: {
    type: String,
    enum: ['sensitivity_analysis', 'compression', 'transcoding', 'full_pipeline'],
    default: 'full_pipeline'
  },
  currentStage: {
    type: String,
    default: 'initializing'
  },
  startTime: {
    type: Date
  },
  endTime: {
    type: Date
  },
  duration: {
    type: Number, // in seconds
    default: 0
  },
  errorMessage: {
    type: String
  },
  retryCount: {
    type: Number,
    default: 0
  },
  maxRetries: {
    type: Number,
    default: 3
  },
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
processingJobSchema.index({ videoId: 1, status: 1 });
processingJobSchema.index({ userId: 1, createdAt: -1 });

// Method to update progress and emit socket event
processingJobSchema.methods.updateProgress = async function(progress, stage = null) {
  this.progress = Math.min(Math.max(progress, 0), 100);
  
  if (stage) {
    this.currentStage = stage;
  }

  // Update status based on progress
  if (this.status === 'queued' && progress > 0) {
    this.status = 'processing';
    this.startTime = new Date();
  }

  await this.save();

  // Emit real-time update to user
  try {
    emitToUser(this.userId.toString(), 'processing_progress', {
      videoId: this.videoId.toString(), // Convert ObjectId to string
      jobId: this._id.toString(),
      progress: this.progress,
      status: this.status,
      stage: this.currentStage,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Failed to emit progress update:', error);
  }

  return this;
};

// Method to mark job as completed
processingJobSchema.methods.complete = async function(metadata = {}) {
  this.status = 'completed';
  this.progress = 100;
  this.endTime = new Date();
  
  if (this.startTime) {
    this.duration = Math.floor((this.endTime - this.startTime) / 1000);
  }

  if (Object.keys(metadata).length > 0) {
    this.metadata = new Map(Object.entries(metadata));
  }

  await this.save();

  // Emit completion event
  try {
    emitToUser(this.userId.toString(), 'processing_complete', {
      videoId: this.videoId.toString(), // Convert ObjectId to string
      jobId: this._id.toString(),
      duration: this.duration,
      metadata: Object.fromEntries(this.metadata || new Map()),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Failed to emit completion event:', error);
  }

  return this;
};

// Method to mark job as failed
processingJobSchema.methods.fail = async function(errorMessage) {
  this.status = 'failed';
  this.errorMessage = errorMessage;
  this.endTime = new Date();
  
  if (this.startTime) {
    this.duration = Math.floor((this.endTime - this.startTime) / 1000);
  }

  await this.save();

  // Emit failure event
  try {
    emitToUser(this.userId.toString(), 'processing_failed', {
      videoId: this.videoId.toString(), // Convert ObjectId to string
      jobId: this._id.toString(),
      error: errorMessage,
      retryCount: this.retryCount,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Failed to emit failure event:', error);
  }

  return this;
};

// Method to retry job
processingJobSchema.methods.retry = async function() {
  if (this.retryCount >= this.maxRetries) {
    throw new Error('Maximum retry attempts reached');
  }

  this.retryCount += 1;
  this.status = 'queued';
  this.progress = 0;
  this.errorMessage = null;
  this.currentStage = 'retrying';

  await this.save();
  return this;
};

// Static method to get active jobs for a user
processingJobSchema.statics.getActiveJobs = function(userId) {
  return this.find({
    userId,
    status: { $in: ['queued', 'processing'] }
  }).populate('videoId', 'title filename');
};

const ProcessingJob = mongoose.model('ProcessingJob', processingJobSchema);

export default ProcessingJob;
