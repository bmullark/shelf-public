const mongoose = require('mongoose');
const { progressFromLogs } = require('../utils/workoutSessionProgress');

const workoutSessionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  workoutDay: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: true,
    index: true,
  },
  phase: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'List',
  },
  // Session timing
  startTime: {
    type: Date,
    default: Date.now,
    index: true,
  },
  endTime: {
    type: Date,
  },
  duration: {
    type: Number, // Total duration in minutes
  },
  // Session status
  status: {
    type: String,
    enum: ['in_progress', 'completed', 'abandoned'],
    default: 'in_progress',
    index: true,
  },
  // Progress tracking
  totalExercises: {
    type: Number,
    default: 0,
  },
  completedExercises: {
    type: Number,
    default: 0,
  },
  skippedExercises: {
    type: Number,
    default: 0,
  },
  // Session notes
  notes: {
    type: String,
    trim: true,
    maxlength: 2000,
  },
  overallRPE: {
    type: Number,
    min: 1,
    max: 10,
  },
  // Personal records achieved in this session
  personalRecords: [{
    exercise: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
    },
    type: {
      type: String,
      enum: ['max_weight', 'max_reps', 'max_volume'],
    },
    value: Number,
    previousBest: Number,
    improvement: Number, // Percentage or absolute improvement
  }],
  // Metadata
  metadata: {
    deviceType: String,       // 'web', 'ios', 'android'
    appVersion: String,
    location: String,         // Optional: gym location
    bodyweight: Number,       // Optional: user's bodyweight at time of workout
    mood: {
      type: String,
      enum: ['great', 'good', 'okay', 'tired', 'poor'],
    },
  },
}, {
  timestamps: true,
});

// Compound indexes for common queries
workoutSessionSchema.index({ user: 1, startTime: -1 });
workoutSessionSchema.index({ user: 1, workoutDay: 1, startTime: -1 });
workoutSessionSchema.index({ user: 1, status: 1 });

// Virtual for exercise logs in this session
workoutSessionSchema.virtual('exerciseLogs', {
  ref: 'ExerciseLog',
  localField: '_id',
  foreignField: 'workoutSession',
});

// Virtual for completion percentage
workoutSessionSchema.virtual('completionPercentage').get(function() {
  if (this.totalExercises === 0) return 0;
  return Math.round((this.completedExercises / this.totalExercises) * 100);
});

// Method to calculate duration
workoutSessionSchema.methods.calculateDuration = function() {
  if (this.endTime && this.startTime) {
    const durationMs = this.endTime - this.startTime;
    this.duration = Math.round(durationMs / (1000 * 60)); // Convert to minutes
  }
};

// Method to update progress
workoutSessionSchema.methods.updateProgress = async function() {
  const ExerciseLog = mongoose.model('ExerciseLog');

  const logs = await ExerciseLog.find({ workoutSession: this._id });

  Object.assign(this, progressFromLogs(logs, this.totalExercises));

  await this.save();
};

// Method to check for personal records
workoutSessionSchema.methods.checkPersonalRecords = async function() {
  const ExerciseLog = mongoose.model('ExerciseLog');

  const logs = await ExerciseLog.find({
    workoutSession: this._id,
    completed: true,
  });

  const prs = [];

  for (const log of logs) {
    // Check max weight PR
    const maxWeightPR = await ExerciseLog.getPersonalBest(this.user, log.exercise, 'weight');
    const currentMaxWeight = Math.max(...log.sets.filter(s => s.completed).map(s => s.weight || 0));

    if (maxWeightPR && currentMaxWeight > 0) {
      const previousBest = await ExerciseLog.find({
        user: this.user,
        exercise: log.exercise,
        completed: true,
        createdAt: { $lt: log.createdAt },
      })
        .sort('-createdAt')
        .limit(1);

      if (previousBest.length > 0) {
        const prevMax = Math.max(...previousBest[0].sets.filter(s => s.completed).map(s => s.weight || 0));
        if (currentMaxWeight > prevMax) {
          prs.push({
            exercise: log.exercise,
            type: 'max_weight',
            value: currentMaxWeight,
            previousBest: prevMax,
            improvement: currentMaxWeight - prevMax,
          });
        }
      }
    }
  }

  this.personalRecords = prs;
  await this.save();
};

// Ensure virtuals are included in JSON output
workoutSessionSchema.set('toJSON', { virtuals: true });
workoutSessionSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('WorkoutSession', workoutSessionSchema);
