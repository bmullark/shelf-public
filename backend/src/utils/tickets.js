const Ticket = require('../models/Ticket');
const Counter = require('../models/Counter');
const { CLAIM_TIMEOUT_MS, MAX_TICKETS_PER_DAY } = require('../config/tickets');

const DAY_MS = 24 * 60 * 60 * 1000;
// Assessment can be redone until a fix is merged or the ticket is closed.
const ASSESSABLE = ['new', 'triaging', 'valid', 'invalid', 'needs_info', 'fix_proposed'];

const event = (type, by, note) => ({ at: new Date(), type, by, ...(note ? { note } : {}) });

/** A ticket as triage sees it: what's needed to judge the bug, never who reported it. */
const toTriageTicket = (t) => ({
  number: t.number,
  title: t.title,
  description: t.description,
  expected: t.expected,
  severity: t.severity,
  context: t.context,
  status: t.status,
  assessment: t.assessment?.verdict ? t.assessment : null,
  fix: t.fix?.issueUrl || t.fix?.prUrl || t.fix?.branch ? t.fix : null,
  createdAt: t.createdAt,
});

/** What the reporter sees about their own ticket. */
const toReporterTicket = (t) => ({
  _id: t._id,
  number: t.number,
  title: t.title,
  severity: t.severity,
  status: t.status,
  summary: t.assessment?.summary ?? null,
  prUrl: t.fix?.prUrl ?? null,
  createdAt: t.createdAt,
});

/** Tickets that are new, or claimed so long ago the claimer must have given up. */
const claimableFilter = (now = new Date()) => ({
  $or: [{ status: 'new' }, { status: 'triaging', claimedAt: { $lt: new Date(now.getTime() - CLAIM_TIMEOUT_MS) } }],
});

const tooManyRecentTickets = async (reporterId, now = new Date()) => {
  const recent = await Ticket.countDocuments({ reporter: reporterId, createdAt: { $gt: new Date(now.getTime() - DAY_MS) } });
  return recent >= MAX_TICKETS_PER_DAY;
};

const createTicket = async ({ reporterId, title, description, expected, severity, context }) =>
  Ticket.create({
    number: await Counter.next('ticket'),
    title,
    description,
    expected,
    severity,
    reporter: reporterId,
    context,
    events: [event('reported', 'reporter')],
  });

/** Claims one ticket (by number) or the oldest claimable one, so two triagers never work on the same ticket. */
const claimTicket = async ({ number, by }) => {
  const now = new Date();
  return Ticket.findOneAndUpdate(
    { ...claimableFilter(now), ...(number != null ? { number } : {}) },
    { $set: { status: 'triaging', claimedAt: now }, $push: { events: event('claimed', by) } },
    { new: true, sort: { number: 1 } }
  );
};

const claimTickets = async ({ limit, by }) => {
  const claimed = [];
  for (let i = 0; i < limit; i += 1) {
    const ticket = await claimTicket({ by });
    if (!ticket) break;
    claimed.push(ticket);
  }
  return claimed;
};

const recordAssessment = async (number, a) =>
  Ticket.findOneAndUpdate(
    { number, status: { $in: ASSESSABLE } },
    {
      $set: {
        status: a.verdict,
        claimedAt: null,
        assessment: {
          verdict: a.verdict,
          summary: a.summary,
          reasoning: a.reasoning,
          suspectedArea: a.suspectedArea,
          confidence: a.confidence,
          assessedBy: a.assessedBy,
          model: a.model,
          assessedAt: new Date(),
        },
      },
      $push: { events: event('assessed', a.assessedBy, `${a.verdict}: ${a.summary}`) },
    },
    { new: true }
  );

/** Records the issue / branch / PR for a fix. A PR moves the ticket to fix_proposed. */
const recordFix = async (number, { issueUrl, branch, prUrl, by }) => {
  const set = { 'fix.updatedAt': new Date() };
  if (issueUrl) set['fix.issueUrl'] = issueUrl;
  if (branch) set['fix.branch'] = branch;
  if (prUrl) {
    set['fix.prUrl'] = prUrl;
    set.status = 'fix_proposed';
  }
  return Ticket.findOneAndUpdate(
    { number, status: { $nin: ['fixed', 'closed'] } },
    { $set: set, $push: { events: event('fix', by, prUrl || issueUrl || branch) } },
    { new: true }
  );
};

/** Gives a claimed ticket back (e.g. the assessment failed) so it's picked up again. */
const releaseTicket = async (number, by) =>
  Ticket.findOneAndUpdate(
    { number, status: 'triaging' },
    { $set: { status: 'new', claimedAt: null }, $push: { events: event('released', by) } },
    { new: true }
  );

/** Marks a ticket fixed (its PR merged) or closed. */
const closeTicket = async (number, { status, by, note }) =>
  Ticket.findOneAndUpdate(
    { number },
    { $set: { status, claimedAt: null }, $push: { events: event(status, by, note) } },
    { new: true }
  );

module.exports = {
  toTriageTicket,
  toReporterTicket,
  claimableFilter,
  tooManyRecentTickets,
  createTicket,
  claimTicket,
  claimTickets,
  recordAssessment,
  recordFix,
  releaseTicket,
  closeTicket,
};
