const DailyPlan = require('../models/DailyPlan');
const Task = require('../models/Task');
const TaskCompletion = require('../models/TaskCompletion');
const List = require('../models/List');
const { compareSuggestions, computeRunUpPrompts } = require('../utils/suggestionRanking');
const { eventPrepForTasks } = require('../utils/eventService');
const { finishedEventFilter, visibleTaskFilter } = require('../utils/eventPeople');
const { getIntentionStatus, intentForList, computeSuggestedOwner } = require('../utils/suggestionEnrichment');

// What to do today: ranked suggestions and run-up prompts for upcoming dated lists.

// Get suggested tasks for today (based on tasks not completed recently)
const getSuggestions = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const WeeklyPlan = require('../models/WeeklyPlan');

    // Get current plan to exclude already-added tasks
    const plan = await DailyPlan.getOrCreateForDate(userId);
    // Handle both populated and unpopulated task references
    const planTaskIds = plan.items.map(i => {
      const task = i.task;
      return task._id ? task._id.toString() : task.toString();
    });

    // Get weekly plan items for today
    const today = new Date();
    const dayOfWeek = today.getUTCDay(); // 0 = Sunday, 1 = Monday, etc.
    const weeklyPlan = await WeeklyPlan.getOrCreateForWeek(userId);

    // Weekly-intent status: how many completions each intended list still needs
    // this week. Drives the intention tier in suggestion ranking so "do X ×N"
    // surfaces its list's tasks until the count is met.
    const intentionStatus = await getIntentionStatus(userId, today);

    // Get items scheduled for today that aren't already in the daily plan
    const weeklyPlanItemsForToday = weeklyPlan.items
      .filter(item => {
        const taskId = item.task._id ? item.task._id.toString() : item.task.toString();
        return item.estimatedDay === dayOfWeek && !planTaskIds.includes(taskId);
      })
      .map(item => item.task);

    // Populate weekly plan tasks
    const weeklyPlanTaskIds = weeklyPlanItemsForToday.map(t =>
      t._id ? t._id : t
    );
    const weeklyPlanTasks = await Task.find({
      _id: { $in: weeklyPlanTaskIds },
      state: { $ne: 'done' },
    }).populate('list', 'name type deadline');

    const nowForWeekly = new Date();
    const weeklyPlanSuggestions = weeklyPlanTasks.map(task => {
      let daysUntilDeadline = null;
      if (task.list?.deadline) {
        daysUntilDeadline = Math.ceil(
          (new Date(task.list.deadline) - nowForWeekly) / (1000 * 60 * 60 * 24)
        );
      }
      return {
        task: task.toObject(),
        list: task.list,
        daysSinceCompletion: null,
        daysUntilDeadline,
        lastCompletedAt: null,
        intent: intentForList(intentionStatus, task.list),
        suggestedOwner: null,
        fromWeeklyPlan: true,
      };
    });

    // Get lists the user has access to (excluding default To Do list).
    // Guest lists hold people, not things to do.
    // An event's build-up tasks stop once the event is over.
    const userLists = await List.find({
      $or: [{ owner: userId }, { members: userId }],
      isDefault: false,
      type: { $ne: 'guests' },
      $nor: [finishedEventFilter(new Date())],
    }).select('_id');
    const listIds = userLists.map(l => l._id);

    // Get tasks from those lists that aren't templates and aren't in today's plan
    const allExcludedIds = [...planTaskIds, ...weeklyPlanTaskIds.map(id => id.toString())];
    const tasks = await Task.find({
      list: { $in: listIds },
      isTemplate: { $ne: true },
      _id: { $nin: allExcludedIds },
      state: { $ne: 'done' }, // Only incomplete tasks
      eventSchedule: null, // recurring events are scheduled, not suggested
      ...visibleTaskFilter(userId),
    }).populate({
      path: 'list',
      select: 'name type deadline members',
      populate: { path: 'members', select: 'name' },
    });

    // For each task, get the most recent completion and compute days-until-list-deadline
    const now = new Date();
    const eventPrepByTask = await eventPrepForTasks(tasks, now);
    const otherSuggestions = await Promise.all(
      tasks.map(async (task) => {
        const lastCompletion = await TaskCompletion.findOne({
          task: task._id,
          skipped: false,
        }).sort({ completedAt: -1 });

        let daysSinceCompletion = null;
        if (lastCompletion) {
          const completedAt = new Date(lastCompletion.completedAt);
          daysSinceCompletion = Math.floor(
            (now - completedAt) / (1000 * 60 * 60 * 24)
          );
        }

        let daysUntilDeadline = null;
        if (task.list?.deadline) {
          const deadline = new Date(task.list.deadline);
          daysUntilDeadline = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
        }

        // Turn-taking: for a shared chore, suggest (not enforce) the member who
        // has gone longest without doing it. Scoped to chore-type tasks.
        const suggestedOwner = await computeSuggestedOwner(task);

        return {
          task: task.toObject(),
          list: task.list,
          daysSinceCompletion,
          daysUntilDeadline,
          lastCompletedAt: lastCompletion?.completedAt || null,
          intent: intentForList(intentionStatus, task.list),
          suggestedOwner,
          eventPrep: eventPrepByTask.get(task._id.toString()) || null,
          fromWeeklyPlan: false,
        };
      })
    );

    // Rank (see suggestionRanking.compareSuggestions):
    //   1. Dated-list urgency (deadline ≤14 days) or prep for an event in the
    //      next 7 days, closest first
    //   2. Active weekly intent still short of its ×N target this week
    //   3. Never completed
    //   4. Most overdue (days-since-completion desc)
    otherSuggestions.sort(compareSuggestions);

    // Combine: weekly plan items first, then other suggestions
    const allSuggestions = [...weeklyPlanSuggestions, ...otherSuggestions];

    // Limit to 20 suggestions total
    res.json({ suggestions: allSuggestions.slice(0, 20) });
  } catch (error) {
    next(error);
  }
};

// Lead-time run-up prompts: dated Lists whose deadline falls in the planning
// lead window (soon enough to plan, not yet surfaced by deadline urgency), so
// the client can nudge the user to plan the run-up (book flights, buy a gift).
// Consistent with "the planning surface is the reminder" — a prompt to plan,
// not a per-task deadline nag.
const getRunUpPrompts = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const datedLists = await List.find({
      archivedAt: null,
      deadline: { $ne: null, $gte: new Date() },
      $or: [{ owner: userId }, { members: userId }],
    }).select('name type color deadline');

    const withCounts = await Promise.all(
      datedLists.map(async (list) => {
        const taskCount = await Task.countDocuments({
          list: list._id,
          isTemplate: { $ne: true },
          archivedAt: null,
        });
        const incompleteCount = await Task.countDocuments({
          list: list._id,
          isTemplate: { $ne: true },
          state: { $ne: 'done' },
          archivedAt: null,
        });
        return { ...list.toObject(), taskCount, incompleteCount };
      })
    );

    const prompts = computeRunUpPrompts(withCounts, new Date());
    res.json({ prompts });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSuggestions,
  getRunUpPrompts,
};
