const List = require('../models/List');
const Task = require('../models/Task');
const User = require('../models/User');
const { TICKET_STATUS_LABEL } = require('../config/tickets');

// Mirrors each bug report ticket as a task on the "Support Tickets" list (the
// list with receivesSupportTickets, set up by scripts/supportTicketsList.js), so
// tickets show up alongside the rest of the project's work. One-way: the
// ticket is the source of truth; ticking the task off doesn't change the ticket.

const SEVERITY_PRIORITY = { blocking: 5, annoying: 3, minor: 2 };
// Statuses where there's nothing left to do; the task is ticked off.
const FINISHED = ['fixed', 'closed', 'invalid'];

const clip = (text, max) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** The task fields for a ticket. `state` is only set once the ticket is finished, so a person can still tick it off sooner. */
const ticketTaskFields = (t) => {
  const context = [t.context?.platform, t.context?.appVersion && `v${t.context.appVersion}`, t.context?.screen].filter(Boolean).join(' · ');
  const a = t.assessment?.verdict ? t.assessment : null;
  const lines = [
    `Ticket #${t.number} · ${t.severity}${context ? ` · ${context}` : ''}`,
    `Status: ${TICKET_STATUS_LABEL[t.status] ?? t.status}`,
    a && `Triage (${a.assessedBy}): ${a.summary}`,
    a?.suspectedArea && `Suspected area: ${a.suspectedArea}`,
    t.fix?.prUrl && `PR: ${t.fix.prUrl}`,
    !t.fix?.prUrl && t.fix?.issueUrl && `Issue: ${t.fix.issueUrl}`,
    '\nReport (written by the user):',
    t.description && `What they were doing: ${t.description}`,
    t.expected && `What they expected: ${t.expected}`,
    !t.description && !t.expected && '(no details given)',
  ].filter(Boolean);
  return {
    title: clip(`#${t.number} ${t.title}`, 200),
    description: clip(lines.join('\n'), 2000),
    priority: SEVERITY_PRIORITY[t.severity] ?? 3,
    ...(FINISHED.includes(t.status) ? { state: 'done' } : {}),
  };
};

/** The Support Tickets list, if one is set up on a live list owned by an admin. */
const findSupportList = async () => {
  const list = await List.findOne({ receivesSupportTickets: true, archivedAt: null }).select('owner');
  if (!list) return null;
  const owner = await User.findById(list.owner).select('isAdmin disabledAt');
  return owner?.isAdmin && !owner.disabledAt ? list : null;
};

/** Creates or updates the ticket's task. Returns the task, or null when no list is set up. */
const syncTicketTask = async (ticket) => {
  const list = await findSupportList();
  if (!list) return null;
  return Task.findOneAndUpdate(
    { ticket: ticket._id },
    { $set: ticketTaskFields(ticket), $setOnInsert: { ticket: ticket._id, list: list._id, owner: list.owner } },
    { upsert: true, new: true }
  );
};

/** For request handlers: mirroring must never fail a report or a triage step. */
const syncTicketTaskSafely = async (ticket) => {
  if (!ticket) return;
  try {
    await syncTicketTask(ticket);
  } catch (error) {
    console.error(`[tickets] couldn't mirror ticket #${ticket.number} to Support Tickets: ${error.message}`);
  }
};

module.exports = { SEVERITY_PRIORITY, ticketTaskFields, findSupportList, syncTicketTask, syncTicketTaskSafely };
