const mongoose = require('mongoose');

const FOLLOW_STATUSES = ['pending', 'following', 'muted', 'declined'];

// A viewer's side of a share. Nothing is visible until it is `following`
// (or `muted`, which still shows the day but sends no notifications).
const circleFollowSchema = new mongoose.Schema({
  share: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CircleShare',
    required: true,
  },
  follower: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  // Denormalised from the share so "who do I follow" is one query.
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: FOLLOW_STATUSES,
    default: 'pending',
  },
}, {
  timestamps: true,
});

circleFollowSchema.index({ share: 1, follower: 1 }, { unique: true });
circleFollowSchema.index({ follower: 1, status: 1 });

module.exports = mongoose.model('CircleFollow', circleFollowSchema);
module.exports.FOLLOW_STATUSES = FOLLOW_STATUSES;
