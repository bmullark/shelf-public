const mongoose = require('mongoose');

// Append-only record of back-office actions (docs/features/admin-panel.md).
// Never updated or deleted by the API.
const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    action: { type: String, required: true, enum: ['user.update', 'user.impersonate'] },
    target: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // { field: { from, to } } — never contains secrets (passwords/tokens aren't editable)
    changes: { type: mongoose.Schema.Types.Mixed, default: {} },
    ip: { type: String, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model('AuditLog', auditLogSchema);
