const mongoose = require('mongoose');

// A trainer's relationship with one client. The client may not have an account
// yet (`clientUser: null`, status `invited`). See docs/features/trainer-portal.md.
const billingSchema = new mongoose.Schema(
  {
    provider: { type: String, enum: ['stripe', null], default: null },
    externalCustomerId: { type: String, default: null },
    plan: { type: String, enum: ['session_pack', 'monthly', 'per_session', null], default: null },
    rate: { type: Number, min: 0, default: null }, // minor units (cents)
    currency: { type: String, default: 'EUR', uppercase: true, trim: true },
    sessionsRemaining: { type: Number, min: 0, default: null },
    status: { type: String, enum: ['none', 'active', 'past_due', 'cancelled'], default: 'none' },
  },
  { _id: false }
);

const trainerClientSchema = new mongoose.Schema(
  {
    trainer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 100 },
    email: { type: String, lowercase: true, trim: true, default: null },
    phone: { type: String, trim: true, default: null },
    goals: { type: String, trim: true, maxlength: 2000, default: '' },
    notes: { type: String, trim: true, maxlength: 5000, default: '' },
    status: { type: String, enum: ['invited', 'active', 'archived'], default: 'invited' },
    billing: { type: billingSchema, default: () => ({}) },
  },
  { timestamps: true }
);

trainerClientSchema.index(
  { trainer: 1, email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string' } } }
);

module.exports = mongoose.model('TrainerClient', trainerClientSchema);
