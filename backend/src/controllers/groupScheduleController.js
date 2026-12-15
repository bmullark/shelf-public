const List = require('../models/List');
const Task = require('../models/Task');
const { memberGroup } = require('../utils/groupAccess');
const { tasksInWindow } = require('../utils/calendarWindow');
const { findUserEvents, buildOccurrences } = require('../utils/eventService');
const { visibleTaskFilter } = require('../utils/eventPeople');

const PERSON = 'name';
const TASK_FIELDS = 'title state deadline startTime list owner assignees recurrence rotation checkOf effort';
const withPeople = (q) =>
  q
    .populate('list', 'name type color')
    .populate('assignees', PERSON)
    .populate('rotation.members', PERSON)
    .populate({ path: 'checkOf', select: 'title state deadline assignees', populate: { path: 'assignees', select: PERSON } });

// GET /api/groups/:id/schedule?from=&to=
//
// Who's doing what across a group's lists (docs/features/family-lens.md). Only
// lists the caller is on count, so a parents-only list stays out of a child's view.
//   - tasks: dated tasks in the window
//   - routines: undated recurring jobs and rotas (whose turn it is)
//   - occurrences: recurring-event occurrences in the window, with assignees
const getGroupSchedule = async (req, res, next) => {
  try {
    const group = await memberGroup(req, res);
    if (!group) return;
    const fromDate = new Date(req.query.from);
    const toDate = new Date(req.query.to);

    const lists = await List.find({ group: group._id, archivedAt: null, $or: [{ owner: req.userId }, { members: req.userId }] })
      .select('name type color')
      .sort({ name: 1 });
    const listIds = lists.map((l) => l._id);
    const base = { list: { $in: listIds }, archivedAt: null, isTemplate: { $ne: true }, eventSchedule: null };
    const visible = visibleTaskFilter(req.userId);

    const [dated, routines, events] = await Promise.all([
      withPeople(Task.find({ ...base, $and: [visible, { $or: [{ deadline: { $nin: [null, ''] } }, { startTime: { $nin: [null, ''] } }] }] }).select(TASK_FIELDS)),
      withPeople(
        Task.find({
          ...base,
          state: { $ne: 'done' },
          $and: [
            visible,
            { $or: [{ deadline: null }, { deadline: '' }, { rotation: { $ne: null } }] },
            { $or: [{ recurrence: { $ne: null } }, { 'rotation.members.1': { $exists: true } }] },
          ],
        })
          .select(TASK_FIELDS)
          .sort({ sortOrder: 1 })
      ),
      findUserEvents(req.userId),
    ]);

    const inGroup = new Set(listIds.map(String));
    const groupEvents = events.filter((e) => e.list && inGroup.has(String(e.list._id || e.list)));
    const occurrences = await buildOccurrences(req.userId, fromDate.getTime(), toDate.getTime(), { events: groupEvents });

    res.json({
      from: fromDate.toISOString(),
      to: toDate.toISOString(),
      members: group.users.map((u) => ({ _id: u._id, name: u.name })),
      lists,
      tasks: tasksInWindow(dated, fromDate.getTime(), toDate.getTime()),
      routines,
      occurrences,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getGroupSchedule };
