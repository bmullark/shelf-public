// DB-facing helpers for recurring event Tasks. The pure expansion maths lives in
// ./eventOccurrences; this module fetches events + linked tasks and composes
// the read models used by the events, calendar and suggestion endpoints.

const Task = require('../models/Task');
const List = require('../models/List');
const TaskCompletion = require('../models/TaskCompletion');
const { expandOccurrences, previousOccurrence } = require('./eventOccurrences');

const DAY_MS = 24 * 60 * 60 * 1000;
// How far ahead an upcoming occurrence boosts its linked (prep) tasks.
const EVENT_PREP_WINDOW_DAYS = 7;

const EVENT_SELECT = 'title description list owner assignees eventSchedule state';

const accessibleListIds = async (userId) => {
  const lists = await List.find({
    archivedAt: null,
    $or: [{ owner: userId }, { members: userId }],
  }).select('_id');
  return lists.map((l) => l._id);
};

// Event tasks the user can see: owned, assigned, or on a list they belong to.
const findUserEvents = async (userId) => {
  const listIds = await accessibleListIds(userId);
  return Task.find({
    archivedAt: null,
    isTemplate: { $ne: true },
    eventSchedule: { $ne: null },
    $or: [{ owner: userId }, { assignees: userId }, { list: { $in: listIds } }],
  })
    .select(EVENT_SELECT)
    .populate('list', 'name type color');
};

const linkedTasksByEvent = async (eventIds) => {
  const linked = await Task.find({ linkedEvent: { $in: eventIds }, archivedAt: null })
    .select('title state linkedEvent list effort')
    .sort({ sortOrder: 1, createdAt: 1 });
  const byEvent = new Map();
  for (const t of linked) {
    const key = t.linkedEvent.toString();
    if (!byEvent.has(key)) byEvent.set(key, []);
    byEvent.get(key).push(t);
  }
  return byEvent;
};

const eventSummary = (event) => ({
  _id: event._id,
  title: event.title,
  description: event.description,
  list: event.list,
  eventSchedule: event.eventSchedule,
  assignees: (event.assignees || []).map((a) => (a && a._id ? a._id : a)),
});

// Completions of the event's linked tasks between the previous occurrence (or a
// one-interval look-back) and this one — the "practised N× since last lesson" count.
const countPrep = async (userId, event, occurrence, linkedIds) => {
  if (linkedIds.length === 0) return 0;
  const startMs = Date.parse(occurrence.start);
  const prev = previousOccurrence(event, startMs);
  const interval = (event.eventSchedule && event.eventSchedule.intervalWeeks) || 1;
  const fromDate = prev ? new Date(prev.start) : new Date(startMs - 7 * interval * DAY_MS);
  return TaskCompletion.countDocuments({
    user: userId,
    task: { $in: linkedIds },
    skipped: { $ne: true },
    completedAt: { $gte: fromDate, $lt: new Date(startMs) },
  });
};

// All occurrences (including cancelled) in [fromMs, toMs] for the user's events,
// each with its event summary, linked tasks and prep count. Sorted by start.
const buildOccurrences = async (userId, fromMs, toMs, { events } = {}) => {
  const source = events || await findUserEvents(userId);
  const expanded = source.flatMap((event) =>
    expandOccurrences(event, fromMs, toMs).map((occ) => ({ event, occ })));
  if (expanded.length === 0) return [];

  const linkedMap = await linkedTasksByEvent([...new Set(expanded.map(({ event }) => event._id))]);
  const result = await Promise.all(expanded.map(async ({ event, occ }) => {
    const linked = linkedMap.get(event._id.toString()) || [];
    const prepCompletions = occ.status === 'cancelled'
      ? 0
      : await countPrep(userId, event, occ, linked.map((t) => t._id));
    return {
      ...occ,
      event: eventSummary(event),
      linkedTasks: linked.map((t) => ({ _id: t._id, title: t.title, state: t.state })),
      prepCompletions,
    };
  }));
  return result.sort((a, b) => a.start.localeCompare(b.start));
};

// For suggestion ranking: taskId → { event, start, daysUntil } for tasks linked
// to an event with a non-cancelled occurrence in the next EVENT_PREP_WINDOW_DAYS.
const eventPrepForTasks = async (tasks, now = new Date()) => {
  const eventIds = [...new Set(tasks.filter((t) => t.linkedEvent).map((t) => t.linkedEvent.toString()))];
  const prepByTask = new Map();
  if (eventIds.length === 0) return prepByTask;

  const events = await Task.find({ _id: { $in: eventIds }, archivedAt: null, eventSchedule: { $ne: null } })
    .select('title eventSchedule');
  const nowMs = now.getTime();
  const nextByEvent = new Map();
  for (const event of events) {
    const next = expandOccurrences(event, nowMs, nowMs + EVENT_PREP_WINDOW_DAYS * DAY_MS)
      .find((o) => o.status !== 'cancelled');
    if (next) {
      nextByEvent.set(event._id.toString(), {
        event: { _id: event._id, title: event.title },
        start: next.start,
        daysUntil: Math.max(0, Math.floor((Date.parse(next.start) - nowMs) / DAY_MS)),
      });
    }
  }
  for (const task of tasks) {
    const prep = task.linkedEvent && nextByEvent.get(task.linkedEvent.toString());
    if (prep) prepByTask.set(task._id.toString(), prep);
  }
  return prepByTask;
};

module.exports = {
  EVENT_PREP_WINDOW_DAYS,
  findUserEvents,
  linkedTasksByEvent,
  buildOccurrences,
  eventPrepForTasks,
};
