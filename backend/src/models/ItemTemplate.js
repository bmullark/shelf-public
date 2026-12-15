const mongoose = require('mongoose');

const itemTemplateSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      enum: ['exercise', 'chore', 'shopping-item', 'project-task', 'general'],
      default: 'general',
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    tags: [{
      type: String,
      lowercase: true,
      trim: true,
    }],
    // Flexible metadata for different categories
    defaultMetadata: {
      // For exercises
      sets: Number,
      reps: Number,
      duration: Number,  // seconds
      restTime: Number,  // seconds between sets
      weight: Number,
      equipment: String,

      // For chores
      estimatedDuration: Number,  // minutes
      frequency: String,

      // For shopping items
      unit: String,
      defaultQuantity: Number,

      // General
      difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard'],
      },

      // Allow any other custom fields
      type: mongoose.Schema.Types.Mixed,
    },
    usageCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient searching
itemTemplateSchema.index({ title: 'text', description: 'text', tags: 'text' });
itemTemplateSchema.index({ category: 1, isPublic: 1 });
itemTemplateSchema.index({ creator: 1 });
itemTemplateSchema.index({ usageCount: -1 });

// Method to check if user can access this template
itemTemplateSchema.methods.canAccess = function(userId) {
  return this.isPublic || this.creator.toString() === userId.toString();
};

// Increment usage count
itemTemplateSchema.methods.incrementUsage = async function() {
  this.usageCount += 1;
  return this.save();
};

const ItemTemplate = mongoose.model('ItemTemplate', itemTemplateSchema);

module.exports = ItemTemplate;
