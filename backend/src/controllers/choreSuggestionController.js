const Task = require('../models/Task');
const List = require('../models/List');
const {
  getIntentionStatus,
  intentForList,
  computeSuggestedOwner,
} = require('../utils/suggestionEnrichment');

// GET /tasks/chore-suggestion: recurring chores that are due, by effort.

const RECURRENCE_DAYS = {
  daily: 1,
  'every-other-day': 2,
  weekly: 7,
  'bi-weekly': 14,
  monthly: 30,
  quarterly: 90,
  'bi-annually': 180,
  annually: 365,
};

async function fetchTasksWithCompletion(listIds, effortFilter) {
  const TaskCompletion = require('../models/TaskCompletion');
  const tasks = await Task.find({
    list: { $in: listIds },
    recurrence: { $ne: null, $exists: true },
    effort: { $exists: true, $ne: null, ...effortFilter },
    state: { $ne: 'done' },
    isTemplate: { $ne: true },
  }).populate({
    path: 'list',
    select: 'name type members',
    populate: { path: 'members', select: 'name' },
  });

  return Promise.all(
    tasks.map(async (task) => {
      const last = await TaskCompletion.findOne({
        task: task._id,
        skipped: false,
      }).sort({ completedAt: -1 });

      const daysSinceCompletion = last
        ? Math.floor((Date.now() - new Date(last.completedAt).getTime()) / (1000 * 60 * 60 * 24))
        : null;

      return { task, daysSinceCompletion };
    })
  );
}

const getChoreSuggestions = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const userLists = await List.find({
      $or: [{ owner: userId }, { members: userId }],
    }).select('_id');
    const listIds = userLists.map(l => l._id);

    // Weekly-intent status + turn-taking, shared with the web suggestions
    // endpoint so both surfaces stay in parity.
    const intentionStatus = await getIntentionStatus(userId);

    const quickTasks = await fetchTasksWithCompletion(listIds, { $lte: 15 });

    quickTasks.sort((a, b) => {
      if (a.daysSinceCompletion === null && b.daysSinceCompletion === null) return 0;
      if (a.daysSinceCompletion === null) return -1;
      if (b.daysSinceCompletion === null) return 1;
      return b.daysSinceCompletion - a.daysSinceCompletion;
    });

    const BUCKETS = [5, 10, 15];
    const suggestions = [];
    const usedIds = new Set();

    for (const bucket of BUCKETS) {
      const candidate = quickTasks.find(
        ({ task }) => task.effort <= bucket && !usedIds.has(task._id.toString())
      );
      if (candidate) {
        suggestions.push({
          task: candidate.task.toObject(),
          effortBucket: bucket,
          daysSinceCompletion: candidate.daysSinceCompletion,
          intent: intentForList(intentionStatus, candidate.task.list),
          suggestedOwner: await computeSuggestedOwner(candidate.task),
        });
        usedIds.add(candidate.task._id.toString());
      }
    }

    // Find the most-overdue long chore (effort > 15)
    const longTasks = await fetchTasksWithCompletion(listIds, { $gt: 15 });
    const overdueLongTasks = longTasks
      .filter(({ task, daysSinceCompletion }) => {
        const period = RECURRENCE_DAYS[task.recurrence];
        if (!period) return false;
        // Never completed = overdue; otherwise check against recurrence period
        return daysSinceCompletion === null || daysSinceCompletion >= period;
      })
      .sort((a, b) => {
        if (a.daysSinceCompletion === null && b.daysSinceCompletion === null) return 0;
        if (a.daysSinceCompletion === null) return -1;
        if (b.daysSinceCompletion === null) return 1;
        return b.daysSinceCompletion - a.daysSinceCompletion;
      });

    let longChore = null;
    if (overdueLongTasks.length > 0) {
      const lc = overdueLongTasks[0];
      longChore = {
        task: lc.task.toObject(),
        daysSinceCompletion: lc.daysSinceCompletion,
        intent: intentForList(intentionStatus, lc.task.list),
        suggestedOwner: await computeSuggestedOwner(lc.task),
      };
    }

    res.json({ suggestions, longChore });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getChoreSuggestions,
};
