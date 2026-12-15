const mongoose = require('mongoose');

const MOMENT_KINDS = ['day_done', 'intention_met', 'list_done'];

// A celebration: the owner finished their day, met a weekly intention or
// finished a shared list. `key` makes each moment happen once
// (`day:YYYY-MM-DD`, `intention:<weekStart>:<intentId>`, `list:<id>`).
// Followers see it in their circle and can cheer it. See docs/features/circle.md.
const circleMomentSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  kind: { type: String, enum: MOMENT_KINDS, required: true },
  key: { type: String, required: true },
  subject: { type: String, enum: ['daily_plan', 'weekly_intentions', 'list'], required: true },
  list: { type: mongoose.Schema.Types.ObjectId, ref: 'List', default: null },
  label: { type: String, default: '' },
  day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
}, {
  timestamps: true,
});

circleMomentSchema.index({ owner: 1, key: 1 }, { unique: true });
circleMomentSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model('CircleMoment', circleMomentSchema);
module.exports.MOMENT_KINDS = MOMENT_KINDS;
