const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Group name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  type: {
    type: String,
    enum: ['household', 'family', 'friends', 'organisation'],
    default: 'friends',
  },
  users: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  admins: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Owner is required'],
  },
  autoAcceptAssignments: {
    type: Boolean,
    default: false,
  },
  // ISO 4217 code for the group's expenses (cost-splitting is single-currency in v1).
  defaultCurrency: {
    type: String,
    default: 'EUR',
    uppercase: true,
    match: [/^[A-Z]{3}$/, 'Currency must be a 3-letter ISO code'],
  },
}, {
  timestamps: true,
});

// Index for user lookups
groupSchema.index({ users: 1 });
groupSchema.index({ owner: 1 });

module.exports = mongoose.model('Group', groupSchema);
