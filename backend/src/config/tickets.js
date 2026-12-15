// Bug report tickets (models/Ticket.js). See docs/features/bug-reports.md.
const TICKET_SEVERITIES = ['minor', 'annoying', 'blocking'];
const TICKET_PLATFORMS = ['web', 'ios', 'android'];
// new → triaging → valid | invalid | needs_info → fix_proposed → fixed | closed
const TICKET_STATUSES = ['new', 'triaging', 'valid', 'invalid', 'needs_info', 'fix_proposed', 'fixed', 'closed'];
const TICKET_VERDICTS = ['valid', 'invalid', 'needs_info'];
// Who assessed it: the n8n workflow via the Claude API, Claude Code in a terminal, or a person.
const TICKET_ASSESSORS = ['claude-api', 'claude-code', 'human'];
// A claimed ticket that hasn't been assessed after this long can be claimed again.
const CLAIM_TIMEOUT_MS = 30 * 60 * 1000;
// Per reporter, per rolling 24 hours.
const MAX_TICKETS_PER_DAY = 10;

// What people see for each status (web/mobile have the same labels in shared/utils/bugReport.ts).
const TICKET_STATUS_LABEL = {
  new: 'Received',
  triaging: 'Being looked at',
  valid: 'Confirmed',
  invalid: 'Not a bug',
  needs_info: 'Needs more detail',
  fix_proposed: 'Fix in review',
  fixed: 'Fixed',
  closed: 'Closed',
};

module.exports = {
  TICKET_STATUS_LABEL,
  TICKET_SEVERITIES,
  TICKET_PLATFORMS,
  TICKET_STATUSES,
  TICKET_VERDICTS,
  TICKET_ASSESSORS,
  CLAIM_TIMEOUT_MS,
  MAX_TICKETS_PER_DAY,
};
