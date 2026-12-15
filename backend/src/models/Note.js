const mongoose = require('mongoose');

const NOTE_VISIBILITIES = ['private', 'shared'];

// A title + body left on a list, optionally on one of its items or on a workout
// session. Who can read it follows the list (docs/features/notes.md).
const noteSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [120, 'Title cannot exceed 120 characters'],
  },
  body: {
    type: String,
    trim: true,
    maxlength: [5000, 'Note cannot exceed 5000 characters'],
    default: '',
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  list: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'List',
    required: true,
  },
  task: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    default: null,
  },
  workoutSession: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WorkoutSession',
    default: null,
  },
  visibility: {
    type: String,
    enum: NOTE_VISIBILITIES,
    default: 'private',
  },
  // Set by a client that may send the same note twice (offline replay).
  clientRef: {
    type: String,
  },
}, {
  timestamps: true,
});

noteSchema.index({ list: 1, createdAt: -1 });
noteSchema.index({ task: 1, createdAt: -1 });
noteSchema.index({ workoutSession: 1 });
noteSchema.index(
  { author: 1, clientRef: 1 },
  { unique: true, partialFilterExpression: { clientRef: { $type: 'string' } } }
);

module.exports = mongoose.model('Note', noteSchema);
module.exports.NOTE_VISIBILITIES = NOTE_VISIBILITIES;
