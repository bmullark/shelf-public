const List = require('../models/List');
const { overlapQuery } = require('../utils/listDates');
const Task = require('../models/Task');
const { tasksInWindow } = require('../utils/calendarWindow');
const { buildOccurrences } = require('../utils/eventService');

// GET /api/calendar?from=&to=
//
// A thin read (not a new store): the calendar is a *view* over dated Lists and
// dated Tasks in a date window. Returns:
//   - lists: Lists the user can access whose `deadline` (event start / project
//     due date) falls in [from, to]. Archived events are included: past events
//     are archived automatically and the calendar is where you find them again.
//   - tasks: non-archived, non-template Tasks owned by or assigned to the user
//     whose `deadline` or `startTime` falls in [from, to].
//   - occurrences: expanded recurring-event occurrences in [from, to]
//     (cancelled ones included, flagged by `status`).
const getCalendar = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { from, to } = req.query;

    const fromDate = new Date(from);
    const toDate = new Date(to);
    const fromMs = fromDate.getTime();
    const toMs = toDate.getTime();

    // Dated lists: `deadline` (start) and `endsAt` are real Dates, so filter in
    // the query. A multi-day event that started before the window still shows.
    const lists = await List.find({
      $and: [
        overlapQuery(fromDate, toDate),
        { $or: [{ owner: userId }, { members: userId }] },
        { $or: [{ archivedAt: null }, { type: 'event' }] },
      ],
    })
      .select('name type color allDay deadline endsAt owner members group archivedAt')
      .sort({ deadline: 1 });

    // Dated tasks: `deadline` / `startTime` are epoch strings, so fetch the
    // user's dated tasks and filter the window in JS (see calendarWindow util).
    const candidateTasks = await Task.find({
      archivedAt: null,
      isTemplate: { $ne: true },
      $and: [
        { $or: [{ owner: userId }, { assignees: userId }] },
        {
          $or: [
            { deadline: { $exists: true, $nin: [null, ''] } },
            { startTime: { $exists: true, $nin: [null, ''] } },
          ],
        },
      ],
    })
      .select('title state deadline startTime list owner assignees')
      .populate('list', 'name type color');

    const tasks = tasksInWindow(candidateTasks, fromMs, toMs);
    const occurrences = await buildOccurrences(userId, fromMs, toMs);

    res.json({
      from: fromDate.toISOString(),
      to: toDate.toISOString(),
      lists,
      tasks,
      occurrences,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getCalendar };
