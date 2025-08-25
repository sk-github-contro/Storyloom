const mongoose = require('mongoose');

const storyClipSchema = new mongoose.Schema({
  mediaFileId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MediaFile',
    required: true
  },
  startTime: {
    type: Number,
    default: 0
  },
  endTime: {
    type: Number,
    required: true
  },
  order: {
    type: Number,
    required: true
  },
  description: String,
  aiGenerated: {
    type: Boolean,
    default: false
  }
});

const storySchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  clips: [storyClipSchema],
  prompt: {
    type: String,
    default: null // The original AI prompt used
  },
  aiGenerated: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft'
  },
  duration: {
    type: Number,
    default: 0 // Total duration in seconds
  },
  tags: [{
    type: String,
    trim: true
  }],
  metadata: {
    totalClips: {
      type: Number,
      default: 0
    },
    averageClipDuration: {
      type: Number,
      default: 0
    },
    aiModel: String,
    generationTime: Number
  }
}, {
  timestamps: true
});

// Indexes for better performance
storySchema.index({ title: 'text', description: 'text' });
storySchema.index({ status: 1 });
storySchema.index({ createdAt: -1 });
storySchema.index({ tags: 1 });

// Virtual for formatted duration
storySchema.virtual('formattedDuration').get(function() {
  const minutes = Math.floor(this.duration / 60);
  const seconds = this.duration % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
});

// Pre-save middleware to calculate duration
storySchema.pre('save', function(next) {
  if (this.clips && this.clips.length > 0) {
    this.duration = this.clips.reduce((total, clip) => {
      return total + (clip.endTime - clip.startTime);
    }, 0);
    
    this.metadata.totalClips = this.clips.length;
    this.metadata.averageClipDuration = this.duration / this.clips.length;
  }
  next();
});

module.exports = mongoose.model('Story', storySchema); 