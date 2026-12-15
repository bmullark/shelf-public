const mongoose = require('mongoose');

const ENCOURAGEMENT_KINDS = ['cheer', 'plan_note', 'nudge'];
const CHEER_EMOJIS = ['👏', '🔥', '💪', '❤️', '🎉'];
const NUDGE_TEMPLATES = ['thinking_of_you', 'you_got_this', 'walk_later', 'how_is_it_going'];
const NOTE_TTL_DAYS = 7;

// Cheers, plan notes and nudges between people in a circle. `targetKey` is
// `date:YYYY-MM-DD` or `task:<id>`; `day` is the owner's plan date (YYYY-MM-DD).
const encouragementSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  kind: { type: String, enum: ENCOURAGEMENT_KINDS, required: true },
  day: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  task: { type: mongoose.Schema.Types.ObjectId, ref: 'Task', default: null },
  targetKey: { type: String, required: true },
  emoji: { type: String, enum: [...CHEER_EMOJIS, null], default: null },
  template: { type: String, enum: [...NUDGE_TEMPLATES, null], default: null },
  text: { type: String, trim: true, maxlength: 280, default: '' },
  seenAt: { type: Date, default: null },
  // Notes and nudges fade; cheers stay with what they cheered.
  expiresAt: { type: Date, default: null },
}, {
  timestamps: true,
});

encouragementSchema.index({ to: 1, createdAt: -1 });
encouragementSchema.index({ to: 1, day: 1 });
encouragementSchema.index(
  { from: 1, targetKey: 1 },
  { unique: true, partialFilterExpression: { kind: 'cheer' } }
);
encouragementSchema.index(
  { from: 1, to: 1, day: 1 },
  { unique: true, partialFilterExpression: { kind: 'nudge' } }
);
encouragementSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('Encouragement', encouragementSchema);
Object.assign(module.exports, { ENCOURAGEMENT_KINDS, CHEER_EMOJIS, NUDGE_TEMPLATES, NOTE_TTL_DAYS });
