const mongoose = require('mongoose');

const typeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Type name is required'],
    unique: true,
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters'],
  },
  format: {
    type: String,
    enum: ['checkbox', 'timed-event', 'counter', 'text', 'workout-list', 'shopping-list'],
    required: [true, 'Format is required'],
  },
  // For list-type formats, specify what item type to show
  itemType: {
    type: String,
    trim: true,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Type', typeSchema);
