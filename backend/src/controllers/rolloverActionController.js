const DailyPlan = require('../models/DailyPlan');
const Task = require('../models/Task');
const TaskCompletion = require('../models/TaskCompletion');

// Acting on a rollover item: complete it, move it, or snooze it.

// Action a rollover item: complete | today | tomorrow | next_week.
// "complete" logs a TaskCompletion dated yesterday and (for non-recurring tasks)
// marks the task done. The other three move the task onto today / tomorrow /
// next-week's plan. In all cases, if yesterday had a plan item for this task
// it's marked completed/skipped so subsequent rollover queries don't include it.
const rolloverAction = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId } = req.params;
    const { action } = req.body;
    const WeeklyPlan = require('../models/WeeklyPlan');

    const validActions = ['complete', 'today', 'tomorrow', 'next_week'];
    if (!validActions.includes(action)) {
      return res.status(400).json({ error: 'Invalid action' });
    }

    const task = await Task.findById(taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const taskOwner = task.owner._id ? task.owner._id.toString() : task.owner.toString();
    const isAssignee = task.assignees.some(a => {
      const id = a._id ? a._id.toString() : a.toString();
      return id === userId.toString();
    });
    if (taskOwner !== userId.toString() && !isAssignee) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const today = DailyPlan.normalizeDate(new Date());
    const yesterday = new Date(today);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);

    // Dismiss any matching item on yesterday's plan so the rollover query
    // doesn't keep returning this task.
    const yesterdayPlan = await DailyPlan.findOne({ user: userId, date: yesterday });
    if (yesterdayPlan) {
      const item = yesterdayPlan.items.find(i => {
        const tid = i.task?._id ? i.task._id.toString() : i.task?.toString();
        return tid === taskId.toString();
      });
      if (item && item.status !== 'completed') {
        item.status = action === 'complete' ? 'completed' : 'skipped';
        item.completedAt = item.completedAt || new Date();
        yesterdayPlan.markModified('items');
        await yesterdayPlan.save();
      }
    }

    if (action === 'complete') {
      const completionDate = new Date(yesterday);
      completionDate.setUTCHours(23, 59, 59, 999);
      await TaskCompletion.create({
        task: taskId,
        user: userId,
        list: task.list,
        completedAt: completionDate,
      });
      const isRecurring =
        (task.schedule && task.schedule.type && task.schedule.type !== 'none') ||
        !!task.recurrence;
      if (!isRecurring) {
        task.state = 'done';
        await task.save();
      }
    } else if (action === 'today') {
      const todayPlan = await DailyPlan.getOrCreateForDate(userId, today);
      await todayPlan.addTask(taskId);
    } else if (action === 'tomorrow') {
      const tomorrow = new Date(today);
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      const tomorrowPlan = await DailyPlan.getOrCreateForDate(userId, tomorrow);
      await tomorrowPlan.addTask(taskId);
      // Only push a deadline forward if it's already in the past — leave
      // future deadlines untouched.
      const deadlineMs = task.deadline ? parseInt(task.deadline, 10) : NaN;
      if (Number.isFinite(deadlineMs) && deadlineMs < today.getTime()) {
        task.deadline = tomorrow.getTime().toString();
        await task.save();
      }
    } else if (action === 'next_week') {
      const nextWeekDate = new Date(today);
      nextWeekDate.setUTCDate(nextWeekDate.getUTCDate() + 7);
      const nextWeekPlan = await WeeklyPlan.getOrCreateForWeek(userId, nextWeekDate);
      await nextWeekPlan.addTask(taskId);
      const deadlineMs = task.deadline ? parseInt(task.deadline, 10) : NaN;
      if (Number.isFinite(deadlineMs) && deadlineMs < today.getTime()) {
        task.deadline = nextWeekDate.getTime().toString();
        await task.save();
      }
    }

    res.json({ ok: true, action });
  } catch (error) {
    next(error);
  }
};

// Snooze a task from the rollover surface for N days (default 7).
// The task isn't modified beyond setting `rolloverSnoozedUntil`; it will
// reappear in rollover once that date is reached.
const ROLLOVER_DISMISS_DAYS = 7;
const dismissRolloverItem = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId } = req.params;

    const task = await Task.findById(taskId);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const taskOwner = task.owner._id ? task.owner._id.toString() : task.owner.toString();
    const isAssignee = task.assignees.some((a) => {
      const id = a._id ? a._id.toString() : a.toString();
      return id === userId.toString();
    });
    if (taskOwner !== userId.toString() && !isAssignee) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const snoozeUntil = new Date();
    snoozeUntil.setUTCDate(snoozeUntil.getUTCDate() + ROLLOVER_DISMISS_DAYS);
    task.rolloverSnoozedUntil = snoozeUntil;
    await task.save();

    // If yesterday's plan has this task as an open item, mark it skipped so
    // Source A doesn't keep surfacing it.
    const today = DailyPlan.normalizeDate(new Date());
    const yesterday = new Date(today);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const yesterdayPlan = await DailyPlan.findOne({ user: userId, date: yesterday });
    if (yesterdayPlan) {
      const item = yesterdayPlan.items.find((i) => {
        const tid = i.task?._id ? i.task._id.toString() : i.task?.toString();
        return tid === taskId.toString();
      });
      if (item && item.status !== 'completed' && item.status !== 'skipped') {
        item.status = 'skipped';
        item.completedAt = item.completedAt || new Date();
        yesterdayPlan.markModified('items');
        await yesterdayPlan.save();
      }
    }

    res.json({ ok: true, snoozedUntil: snoozeUntil });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  rolloverAction,
  dismissRolloverItem,
};
