const mongoose = require('mongoose');

const taskCompletionSchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    list: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'List',
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
    skipped: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      trim: true,
    },

    // Rich execution data for tracking detailed performance
    executionData: {
      // For workout tracking: set-by-set logging
      sets: [{
        setNumber: Number,
        weight: Number,
        reps: Number,
        duration: Number,  // for timed exercises
        restTime: Number,  // actual rest taken
        rpe: Number,       // Rate of Perceived Exertion (1-10)
        notes: String,
        completedAt: Date,
      }],

      // For time-based tasks
      totalDuration: Number,  // seconds
      startTime: Date,
      endTime: Date,

      // For chores/tasks with subtasks
      subtasksCompleted: [String],

      // General metrics
      difficultyRating: Number,  // 1-5
      qualityRating: Number,     // 1-5

      // Allow any additional custom fields
      type: mongoose.Schema.Types.Mixed,
    },

    // Optional metadata for different task types (kept for backward compatibility)
    metadata: {
      // Messages
      price: Number,
      quantity: Number,
      store: String,

      // Workout items
      sets: Number,
      reps: [Number],
      weight: Number,
      duration: Number,

      // Learning items
      minutesPracticed: Number,
      difficulty: {
        type: String,
        enum: ['easy', 'medium', 'hard'],
      },

      // General progress
      rating: {
        type: Number,
        min: 1,
        max: 5,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for common queries
taskCompletionSchema.index({ task: 1, completedAt: -1 });
taskCompletionSchema.index({ user: 1, completedAt: -1 });
taskCompletionSchema.index({ list: 1, completedAt: -1 });
taskCompletionSchema.index({ completedAt: -1 });

// Static method to get completion count for a task
taskCompletionSchema.statics.getCompletionCount = async function(taskId) {
  return this.countDocuments({ task: taskId, skipped: false });
};

// Static method to get completion history for a task
taskCompletionSchema.statics.getHistory = async function(taskId, limit = 10) {
  return this.find({ task: taskId })
    .sort({ completedAt: -1 })
    .limit(limit)
    .populate('user', 'name');
};

// Static method to get completions for a date range
taskCompletionSchema.statics.getForDateRange = async function(userId, startDate, endDate) {
  return this.find({
    user: userId,
    completedAt: {
      $gte: startDate,
      $lte: endDate,
    },
  })
    .populate('task', 'title')
    .sort({ completedAt: -1 });
};

module.exports = mongoose.model('TaskCompletion', taskCompletionSchema);
