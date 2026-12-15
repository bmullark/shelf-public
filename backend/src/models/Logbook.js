const mongoose = require('mongoose');

const logbookSchema = new mongoose.Schema({
  task: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    required: [true, 'Task is required'],
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User is required'],
  },
  date: {
    type: Number, // Epoch timestamp
    required: [true, 'Date is required'],
    default: () => Date.now(),
  },
  event: {
    type: String,
    enum: ['created', 'updated', 'deleted'],
    required: [true, 'Event type is required'],
  },
}, {
  timestamps: true,
});

// Index for common queries
logbookSchema.index({ task: 1, date: -1 });
logbookSchema.index({ user: 1, date: -1 });
logbookSchema.index({ event: 1 });

module.exports = mongoose.model('Logbook', logbookSchema);
