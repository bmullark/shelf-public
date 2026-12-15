const mongoose = require('mongoose');

const SHARE_SUBJECTS = ['daily_plan', 'weekly_intentions', 'list'];
const SHARE_DETAILS = ['progress', 'titles'];

// One grant: what the owner shares (their day, their week's intentions or one
// list), with whom (a contact or a group) and how much (progress counts or
// item titles). Followers only ever
// see the projection (utils/circleProjection.js). See docs/features/circle.md.
const circleShareSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  audience: {
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  subject: {
    type: String,
    enum: SHARE_SUBJECTS,
    default: 'daily_plan',
  },
  list: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'List',
    default: null,
  },
  detail: {
    type: String,
    enum: SHARE_DETAILS,
    default: 'progress',
  },
  // Tell followers when the day is done, a weekly intention is met or the list is finished.
  celebrate: {
    type: Boolean,
    default: false,
  },
  pausedUntil: {
    type: Date,
    default: null,
  },
}, {
  timestamps: true,
});

circleShareSchema.pre('validate', function requireOneAudience(next) {
  const hasGroup = Boolean(this.audience?.group);
  const hasUser = Boolean(this.audience?.user);
  if (hasGroup === hasUser) this.invalidate('audience', 'Share with either a group or a person');
  if ((this.subject === 'list') !== Boolean(this.list)) this.invalidate('list', 'A list share names its list (and only a list share does)');
  next();
});

circleShareSchema.index({ owner: 1, subject: 1 });
circleShareSchema.index({ list: 1 });
circleShareSchema.index({ 'audience.group': 1 });
circleShareSchema.index({ 'audience.user': 1 });

module.exports = mongoose.model('CircleShare', circleShareSchema);
module.exports.SHARE_SUBJECTS = SHARE_SUBJECTS;
module.exports.SHARE_DETAILS = SHARE_DETAILS;
