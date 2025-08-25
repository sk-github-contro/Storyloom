const mongoose = require('mongoose');

const mediaFileSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['video', 'image'],
    required: true
  },
  url: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  transcription: {
    type: String,
    default: null
  },
  tags: [{
    type: String,
    trim: true
  }],
  description: {
    type: String,
    default: null
  },
  detailedAnalysis: {
    primaryObjects: [String],
    secondaryObjects: [String],
    scene: String,
    mood: String,
    colors: [String],
    composition: String,
    context: String
  },
  duration: {
    type: Number,
    default: null // Only for videos
  },
  thumbnail: {
    type: String,
    default: null
  },
  metadata: {
    resolution: String,
    fps: Number,
    codec: String,
    format: String
  },
  aiProcessed: {
    type: Boolean,
    default: false
  },
  processingStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  }
}, {
  timestamps: true
});

// Indexes for better performance
mediaFileSchema.index({ name: 'text', transcription: 'text' });
mediaFileSchema.index({ type: 1 });
mediaFileSchema.index({ tags: 1 });
mediaFileSchema.index({ uploadedAt: -1 });

// Virtual for formatted duration
mediaFileSchema.virtual('formattedDuration').get(function() {
  if (!this.duration) return null;
  const minutes = Math.floor(this.duration / 60);
  const seconds = this.duration % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
});

// Virtual for formatted size
mediaFileSchema.virtual('formattedSize').get(function() {
  const mb = this.size / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
});

module.exports = mongoose.model('MediaFile', mediaFileSchema); 