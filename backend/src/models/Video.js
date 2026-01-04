/**
 * Video Model
 * Stores video metadata, processing status, and sensitivity analysis results
 */

import mongoose from 'mongoose';

const videoSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  tenantId: {
    type: String,
    required: true,
    index: true
  },
  title: {
    type: String,
    required: [true, 'Video title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  filename: {
    type: String,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  hlsPath: {
    type: String,
    default: null
  },
  streamReady: {
    type: Boolean,
    default: false
  },
  fileSize: {
    type: Number,
    required: true
  },
  duration: {
    type: Number, // in seconds
    default: 0
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending',
    index: true
  },
  // Sensitivity Analysis Fields
  sensitivityStatus: {
    type: String,
    enum: ['pending', 'safe', 'flagged', 'failed'],
    default: 'pending'
  },
  sensitivityScore: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  flagReason: {
    type: String,
    default: ''
  },
  // Storage information
  storageType: {
    type: String,
    enum: ['local', 's3'],
    default: 'local'
  },
  // Metadata
  metadata: {
    codec: String,
    resolution: String,
    bitrate: Number,
    frameRate: Number,
    aspectRatio: String
  },
  // Video statistics
  views: {
    type: Number,
    default: 0
  },
  tags: [{
    type: String,
    trim: true
  }],
  // Timestamps
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  processedAt: {
    type: Date
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient queries
videoSchema.index({ userId: 1, tenantId: 1 });
videoSchema.index({ status: 1, uploadedAt: -1 });
videoSchema.index({ sensitivityStatus: 1 });
videoSchema.index({ title: 'text', description: 'text', tags: 'text' });

// Virtual to populate user details
videoSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true
});

// Method to increment view count
videoSchema.methods.incrementViews = async function() {
  this.views += 1;
  await this.save();
};

// Method to update processing status
videoSchema.methods.updateStatus = async function(status, additionalData = {}) {
  this.status = status;
  
  if (status === 'completed') {
    this.processedAt = new Date();
  }
  
  Object.assign(this, additionalData);
  await this.save();
};

// Static method to get user's videos
videoSchema.statics.getUserVideos = function(userId, tenantId, filters = {}) {
  const query = { userId, tenantId, ...filters };
  return this.find(query).sort({ uploadedAt: -1 });
};

// Static method to get tenant videos (for admins)
videoSchema.statics.getTenantVideos = function(tenantId, filters = {}) {
  const query = { tenantId, ...filters };
  return this.find(query).populate('userId', 'firstName lastName email').sort({ uploadedAt: -1 });
};

const Video = mongoose.model('Video', videoSchema);

export default Video;
