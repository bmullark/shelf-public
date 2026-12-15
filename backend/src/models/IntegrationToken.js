const mongoose = require('mongoose');
const { INTEGRATION_SCOPES, LIST_SCOPES } = require('../config/integrations');

// A long-lived credential an outside system (an n8n workflow, a form backend)
// uses to write to one list. Only a SHA-256 hash of the secret is stored; the
// plaintext is shown once, when the token is created. See
// docs/features/guest-lists.md.
const integrationTokenSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    // The list admin who created it. Writes are made on their behalf, and the
    // token stops working if they lose admin rights on the list.
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // The one list a list-scoped token (guests:write) may write to. Null for tickets:triage.
    list: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'List',
      default: null,
      index: true,
      required() {
        return this.scopes?.some((s) => LIST_SCOPES.includes(s));
      },
    },
    scopes: {
      type: [{ type: String, enum: INTEGRATION_SCOPES }],
      validate: [(v) => v.length > 0, 'At least one scope is required'],
    },
    tokenHash: { type: String, required: true, unique: true, select: false },
    // First characters of the token, so people can tell tokens apart in the UI.
    prefix: { type: String, required: true },
    lastUsedAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('IntegrationToken', integrationTokenSchema);
