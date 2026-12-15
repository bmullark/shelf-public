const mongoose = require('mongoose');
const {
  TICKET_SEVERITIES,
  TICKET_PLATFORMS,
  TICKET_STATUSES,
  TICKET_VERDICTS,
  TICKET_ASSESSORS,
} = require('../config/tickets');

// A bug report from inside the app, and what triage decided about it.
// See docs/features/bug-reports.md.
const ticketSchema = new mongoose.Schema(
  {
    // Human-friendly id ("#12"), from Counter 'ticket'.
    number: { type: Number, required: true, unique: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    // What they were doing and what happened.
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    expected: { type: String, trim: true, maxlength: 2000, default: '' },
    severity: { type: String, enum: TICKET_SEVERITIES, default: 'annoying' },
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Captured by the app, not typed by the reporter.
    context: {
      platform: { type: String, enum: TICKET_PLATFORMS, required: true },
      appVersion: { type: String, trim: true, maxlength: 50, default: '' },
      screen: { type: String, trim: true, maxlength: 200, default: '' },
      device: { type: String, trim: true, maxlength: 300, default: '' },
    },
    status: { type: String, enum: TICKET_STATUSES, default: 'new', index: true },
    claimedAt: { type: Date, default: null },
    assessment: {
      verdict: { type: String, enum: TICKET_VERDICTS },
      summary: { type: String, maxlength: 1000 },
      reasoning: { type: String, maxlength: 5000 },
      suspectedArea: { type: String, maxlength: 300 },
      confidence: { type: String, enum: ['low', 'medium', 'high'] },
      assessedBy: { type: String, enum: TICKET_ASSESSORS },
      model: { type: String, maxlength: 100 },
      assessedAt: { type: Date },
    },
    fix: {
      issueUrl: { type: String, maxlength: 500 },
      branch: { type: String, maxlength: 200 },
      prUrl: { type: String, maxlength: 500 },
      updatedAt: { type: Date },
    },
    // Append-only trail of what happened to the ticket.
    events: [
      {
        _id: false,
        at: { type: Date, default: Date.now },
        type: { type: String, required: true },
        by: { type: String, required: true },
        note: { type: String, maxlength: 1000 },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Ticket', ticketSchema);
