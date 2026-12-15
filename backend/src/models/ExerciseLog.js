const mongoose = require('mongoose');

const exerciseLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  workoutSession: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WorkoutSession',
    required: true,
    index: true,
  },
  exercise: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: true,
    index: true,
  },
  // The exercise the user actually performed when they swapped the prescribed
  // `exercise` mid-session (rack taken, injury, machine unavailable…). The log
  // stays attributed to the prescribed slot so the plan/history line up, but the
  // sets logged reflect this substitute. Absent when nothing was swapped.
  substitutedExercise: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    index: true,
  },
  // Data for each set
  sets: [{
    setNumber: {
      type: Number,
      required: true,
    },
    weight: {
      type: Number,
      min: 0,
    },
    reps: {
      type: Number,
      min: 0,
    },
    rpe: {
      type: Number,
      min: 1,
      max: 10,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  }],
  // Overall exercise completion
  completed: {
    type: Boolean,
    default: false,
  },
  skipped: {
    type: Boolean,
    default: false,
  },
  skipReason: {
    type: String,
    trim: true,
    maxlength: 200,
  },
  // Overall notes for this exercise in this session
  notes: {
    type: String,
    trim: true,
    maxlength: 1000,
  },
}, {
  timestamps: true,
});

// Compound indexes for common queries
exerciseLogSchema.index({ user: 1, exercise: 1, createdAt: -1 });
exerciseLogSchema.index({ user: 1, substitutedExercise: 1, createdAt: -1 });
exerciseLogSchema.index({ user: 1, workoutSession: 1 });

/**
 * Mongo filter selecting logs whose *sets reflect the real performance* of
 * `exerciseId`: either it was the prescribed exercise and not swapped away, or it
 * was performed as a substitute for something else. Used for personal-best and
 * average calculations so a swapped-away session (whose weights belong to a
 * different movement) never pollutes this exercise's numbers.
 */
exerciseLogSchema.statics.performanceMatch = function (userId, exerciseId) {
  return {
    user: userId,
    $or: [
      { exercise: exerciseId, substitutedExercise: null },
      { substitutedExercise: exerciseId },
    ],
  };
};

/** JS equivalent of {@link performanceMatch} for an already-populated log. */
exerciseLogSchema.statics.reflectsExercise = function (log, exerciseId) {
  const id = (ref) => (ref && ref._id ? ref._id.toString() : ref ? ref.toString() : null);
  const target = exerciseId.toString();
  const prescribed = id(log.exercise);
  const substitute = id(log.substitutedExercise);
  if (substitute) return substitute === target;
  return prescribed === target;
};

// Virtual for total volume (weight × reps) across all sets
exerciseLogSchema.virtual('totalVolume').get(function() {
  return this.sets.reduce((total, set) => {
    if (set.completed && set.weight && set.reps) {
      return total + (set.weight * set.reps);
    }
    return total;
  }, 0);
});

// Method to get personal best for this exercise
exerciseLogSchema.statics.getPersonalBest = async function(userId, exerciseId, metric = 'weight') {
  // Only logs whose sets are truly this exercise's performance (excludes sessions
  // where it was prescribed but swapped away). Completion is judged per-set —
  // the mobile player logs `set.completed` without ever flipping the log-level
  // `completed` flag, so requiring that flag here would hide real history.
  const logs = await this.find(this.performanceMatch(userId, exerciseId)).sort('-createdAt');

  let best = null;

  for (const log of logs) {
    for (const set of log.sets) {
      if (!set.completed) continue;

      if (metric === 'weight') {
        if (!best || set.weight > best.value) {
          best = {
            value: set.weight,
            reps: set.reps,
            date: log.createdAt,
            logId: log._id,
          };
        }
      } else if (metric === 'reps') {
        if (!best || set.reps > best.value) {
          best = {
            value: set.reps,
            weight: set.weight,
            date: log.createdAt,
            logId: log._id,
          };
        }
      } else if (metric === 'volume') {
        const volume = set.weight * set.reps;
        if (!best || volume > best.value) {
          best = {
            value: volume,
            weight: set.weight,
            reps: set.reps,
            date: log.createdAt,
            logId: log._id,
          };
        }
      }
    }
  }

  return best;
};

// Method to get recent performance history. Includes sessions where this
// exercise was the prescribed slot *and* sessions where it stood in as a
// substitute for another, so the swap shows up in both exercises' histories.
// Filters on a completed set (not the log-level `completed` flag, which the
// mobile player never sets) and populates both exercise refs so callers can
// label the swap.
exerciseLogSchema.statics.getRecentHistory = async function(userId, exerciseId, limit = 10) {
  return this.find({
    user: userId,
    $or: [{ exercise: exerciseId }, { substitutedExercise: exerciseId }],
    'sets.completed': true,
  })
    .sort('-createdAt')
    .limit(limit)
    .populate('workoutSession', 'startTime duration status')
    .populate('exercise', 'title')
    .populate('substitutedExercise', 'title');
};

// Ensure virtuals are included in JSON output
exerciseLogSchema.set('toJSON', { virtuals: true });
exerciseLogSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('ExerciseLog', exerciseLogSchema);
