const Task = require('../models/Task');
const List = require('../models/List');
const { canReadTask, canUpdateTask } = require('../utils/taskAccess');
const { normalizeEventSchedule } = require('../utils/eventSchedule');
const {
  MAX_WINDOW_DAYS,
  expandOccurrences,
  applyOccurrenceException,
  zonedToUtcMs,
} = require('../utils/eventOccurrences');
const { findUserEvents, linkedTasksByEvent, buildOccurrences } = require('../utils/eventService');

const DAY_MS = 24 * 60 * 60 * 1000;
const UPCOMING_WEEKS = 8;

const loadEvent = async (req, res, { write = false } = {}) => {
  const event = await Task.findOne({ _id: req.params.id, archivedAt: null, eventSchedule: { $ne: null } });
  if (!event) {
    res.status(404).json({ error: 'Event not found' });
    return null;
  }
  const allowed = write ? await canUpdateTask(event, req.userId) : await canReadTask(event, req.userId);
  if (!allowed) {
    res.status(403).json({ error: 'Access denied' });
    return null;
  }
  return event;
};

const checkListAccess = async (listId, userId, res) => {
  if (!listId) return true;
  const list = await List.findOne({ _id: listId, archivedAt: null }).select('owner members');
  if (!list || !list.hasAccess(userId)) {
    res.status(403).json({ error: 'List not found or access denied' });
    return false;
  }
  return true;
};

const eventDetail = async (event, userId) => {
  await event.populate('list', 'name type color');
  const nowMs = Date.now();
  const [linked, upcoming] = await Promise.all([
    linkedTasksByEvent([event._id]),
    buildOccurrences(userId, nowMs, nowMs + UPCOMING_WEEKS * 7 * DAY_MS, { events: [event] }),
  ]);
  return {
    event,
    linkedTasks: linked.get(event._id.toString()) || [],
    upcoming,
  };
};

// GET /api/events/occurrences?from=&to=
const listOccurrences = async (req, res, next) => {
  try {
    const fromMs = Date.parse(req.query.from);
    const toMs = Date.parse(req.query.to);
    if (toMs < fromMs || toMs - fromMs > MAX_WINDOW_DAYS * DAY_MS) {
      return res.status(400).json({ error: `Window must be 0-${MAX_WINDOW_DAYS} days` });
    }
    const occurrences = await buildOccurrences(req.userId, fromMs, toMs);
    res.json({ from: new Date(fromMs).toISOString(), to: new Date(toMs).toISOString(), occurrences });
  } catch (error) {
    next(error);
  }
};

// GET /api/events — the user's event series (for list views + link pickers).
const listEvents = async (req, res, next) => {
  try {
    const events = await findUserEvents(req.userId);
    res.json({ events });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/:id
const getEvent = async (req, res, next) => {
  try {
    const event = await loadEvent(req, res);
    if (!event) return;
    res.json(await eventDetail(event, req.userId));
  } catch (error) {
    next(error);
  }
};

// POST /api/events
const createEvent = async (req, res, next) => {
  try {
    const { title, description, list } = req.body;
    const { value: eventSchedule, error } = normalizeEventSchedule(req.body.eventSchedule);
    if (error || !eventSchedule) return res.status(400).json({ error: error || 'eventSchedule is required' });
    if (!await checkListAccess(list, req.userId, res)) return;

    const event = await Task.create({
      title,
      description,
      list: list || undefined,
      owner: req.userId,
      assignees: [req.userId],
      assigneeStatus: { [req.userId.toString()]: 'accepted' },
      state: 'todo',
      effort: eventSchedule.durationMinutes,
      eventSchedule,
    });
    res.status(201).json(await eventDetail(event, req.userId));
  } catch (error) {
    next(error);
  }
};

// PUT /api/events/:id
const updateEvent = async (req, res, next) => {
  try {
    const event = await loadEvent(req, res, { write: true });
    if (!event) return;
    const { title, description, list } = req.body;

    if (req.body.eventSchedule !== undefined) {
      const { value, error } = normalizeEventSchedule(req.body.eventSchedule, event.eventSchedule);
      if (error || !value) return res.status(400).json({ error: error || 'eventSchedule is required' });
      event.eventSchedule = value;
      event.effort = value.durationMinutes;
    }
    if (list !== undefined) {
      if (!await checkListAccess(list, req.userId, res)) return;
      event.list = list || undefined;
    }
    if (title !== undefined) event.title = title;
    if (description !== undefined) event.description = description;

    await event.save();
    res.json(await eventDetail(event, req.userId));
  } catch (error) {
    next(error);
  }
};

// PUT /api/events/:id/occurrences/:date — cancel / move / restore one occurrence.
const setOccurrence = async (req, res, next) => {
  try {
    const event = await loadEvent(req, res, { write: true });
    if (!event) return;
    const { date } = req.params;
    const { status, newDate, newStartTime } = req.body;
    const schedule = event.eventSchedule;

    // The date must be a real occurrence of the series (its original date).
    const dayStart = zonedToUtcMs(date, '00:00', schedule.timezone);
    const isOccurrence = expandOccurrences(
      { eventSchedule: { ...schedule.toObject(), exceptions: [] } },
      dayStart,
      dayStart + DAY_MS - 1,
    ).some((o) => o.occurrenceDate === date);
    if (!isOccurrence) return res.status(400).json({ error: 'No occurrence on that date' });

    schedule.exceptions = applyOccurrenceException(schedule.exceptions, { date, status, newDate, newStartTime });
    event.markModified('eventSchedule');
    await event.save();

    const occurrences = await buildOccurrences(req.userId, dayStart - 8 * DAY_MS, dayStart + 9 * DAY_MS, { events: [event] });
    res.json({ occurrence: occurrences.find((o) => o.occurrenceDate === date) || null });
  } catch (error) {
    next(error);
  }
};

// PUT /api/events/:id/linked-tasks — link or unlink an existing task.
const setLinkedTask = async (req, res, next) => {
  try {
    const event = await loadEvent(req, res);
    if (!event) return;
    const task = await Task.findOne({ _id: req.body.taskId, archivedAt: null });
    if (!task || !await canUpdateTask(task, req.userId)) {
      return res.status(404).json({ error: 'Task not found' });
    }
    if (task.eventSchedule) return res.status(400).json({ error: 'An event cannot be linked to another event' });

    const linked = req.body.linked !== false;
    if (!linked && String(task.linkedEvent) !== String(event._id)) {
      return res.json({ task });
    }
    task.linkedEvent = linked ? event._id : null;
    await task.save();
    res.json({ task });
  } catch (error) {
    next(error);
  }
};

// POST /api/events/:id/linked-tasks — create a prep task linked to the event,
// filed on the event's list.
const createLinkedTask = async (req, res, next) => {
  try {
    const event = await loadEvent(req, res, { write: true });
    if (!event) return;
    const { title, effort } = req.body;
    const task = await Task.create({
      title,
      owner: req.userId,
      assignees: [req.userId],
      assigneeStatus: { [req.userId.toString()]: 'accepted' },
      state: 'todo',
      list: event.list || undefined,
      effort: effort || undefined,
      linkedEvent: event._id,
    });
    res.status(201).json({ task });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listOccurrences,
  listEvents,
  getEvent,
  createEvent,
  updateEvent,
  setOccurrence,
  setLinkedTask,
  createLinkedTask,
};
