const DailyPlan = require('../models/DailyPlan');
const Task = require('../models/Task');
const TaskCompletion = require('../models/TaskCompletion');

// Yesterday's leftovers: unfinished plan items, missed recurring tasks, past deadlines.

// Get rollover items: things from yesterday that weren't completed,
// missed recurring tasks, and past-deadline tasks (capped to 14 days).
// De-duplicated and filtered to exclude:
//   - tasks already on today / tomorrow / this week / next week plans
//   - tasks completed today
//   - tasks the user has explicitly snoozed via rolloverSnoozedUntil
// Returns at most ROLLOVER_RESULT_LIMIT items, sorted by source priority
// (yesterday_plan → past_deadline → missed_recurring), with past_deadline
// ordered most-recent-first.
const ROLLOVER_DEADLINE_LOOKBACK_DAYS = 14;
const ROLLOVER_RESULT_LIMIT = 20;
const ROLLOVER_SOURCE_RANK = {
  yesterday_plan: 0,
  past_deadline: 1,
  missed_recurring: 2,
};

const getRollover = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const WeeklyPlan = require('../models/WeeklyPlan');

    const today = DailyPlan.normalizeDate(new Date());
    const yesterday = new Date(today);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const tomorrow = new Date(today);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    const nextWeekDate = new Date(today);
    nextWeekDate.setUTCDate(nextWeekDate.getUTCDate() + 7);
    const deadlineCutoff = new Date(today);
    deadlineCutoff.setUTCDate(deadlineCutoff.getUTCDate() - ROLLOVER_DEADLINE_LOOKBACK_DAYS);
    const now = new Date();

    const [yesterdayPlan, todayPlan, tomorrowPlan, thisWeekPlan, nextWeekPlan] = await Promise.all([
      DailyPlan.findOne({ user: userId, date: yesterday }),
      DailyPlan.findOne({ user: userId, date: today }),
      DailyPlan.findOne({ user: userId, date: tomorrow }),
      WeeklyPlan.findOne({ user: userId, weekStartDate: WeeklyPlan.getWeekStart(today) }),
      WeeklyPlan.findOne({ user: userId, weekStartDate: WeeklyPlan.getWeekStart(nextWeekDate) }),
    ]);

    const excludedTaskIds = new Set();
    const collectIds = (plan) => {
      if (!plan) return;
      for (const item of plan.items) {
        const tid = item.task?._id ? item.task._id.toString() : item.task?.toString();
        if (tid) excludedTaskIds.add(tid);
      }
    };
    collectIds(todayPlan);
    collectIds(tomorrowPlan);
    collectIds(thisWeekPlan);
    collectIds(nextWeekPlan);

    const completionsToday = await TaskCompletion.find({
      user: userId,
      completedAt: { $gte: today },
      skipped: { $ne: true },
    }).select('task');
    for (const c of completionsToday) excludedTaskIds.add(c.task.toString());

    // Source A: yesterday's plan items not completed/skipped
    const sources = new Map(); // taskId -> { source, daysOverdue? }
    if (yesterdayPlan) {
      for (const item of yesterdayPlan.items) {
        if (item.status === 'completed' || item.status === 'skipped') continue;
        const tid = item.task?._id ? item.task._id.toString() : item.task?.toString();
        if (!tid || excludedTaskIds.has(tid)) continue;
        sources.set(tid, { source: 'yesterday_plan' });
      }
    }

    // Source B: recurring tasks whose schedule matched yesterday and have no
    // completion logged for yesterday.
    const yesterdayDayOfWeek = yesterday.getUTCDay();
    const yesterdayDayOfMonth = yesterday.getUTCDate();
    const yesterdayEnd = new Date(today.getTime() - 1);

    const recurringCandidates = await Task.find({
      $and: [
        { $or: [{ assignees: userId }, { owner: userId }] },
        {
          $or: [
            { 'schedule.type': 'daily' },
            { 'schedule.type': 'weekly', 'schedule.daysOfWeek': yesterdayDayOfWeek },
            { 'schedule.type': 'monthly', 'schedule.dayOfMonth': yesterdayDayOfMonth },
          ],
        },
        {
          $or: [
            { 'schedule.startDate': { $exists: false } },
            { 'schedule.startDate': null },
            { 'schedule.startDate': { $lte: yesterday } },
          ],
        },
        {
          $or: [
            { 'schedule.endDate': { $exists: false } },
            { 'schedule.endDate': null },
            { 'schedule.endDate': { $gte: yesterday } },
          ],
        },
        {
          $or: [
            { rolloverSnoozedUntil: { $exists: false } },
            { rolloverSnoozedUntil: null },
            { rolloverSnoozedUntil: { $lte: now } },
          ],
        },
        { isTemplate: { $ne: true } },
        { state: { $ne: 'done' } },
      ],
    });

    const completionsYesterday = await TaskCompletion.find({
      user: userId,
      task: { $in: recurringCandidates.map(t => t._id) },
      completedAt: { $gte: yesterday, $lte: yesterdayEnd },
      skipped: { $ne: true },
    }).select('task');
    const completedYesterdayIds = new Set(completionsYesterday.map(c => c.task.toString()));

    for (const task of recurringCandidates) {
      const tid = task._id.toString();
      if (excludedTaskIds.has(tid) || sources.has(tid)) continue;
      if (completedYesterdayIds.has(tid)) continue;
      sources.set(tid, { source: 'missed_recurring' });
    }

    // Source C: tasks with deadline within the last 14 days (and not yet done).
    // `deadline` is stored as an epoch string.
    const deadlineCandidates = await Task.find({
      $or: [{ owner: userId }, { assignees: userId }],
      isTemplate: { $ne: true },
      state: { $ne: 'done' },
      deadline: { $exists: true, $nin: [null, ''] },
      $and: [
        {
          $or: [
            { rolloverSnoozedUntil: { $exists: false } },
            { rolloverSnoozedUntil: null },
            { rolloverSnoozedUntil: { $lte: now } },
          ],
        },
      ],
    });
    const todayMillis = today.getTime();
    const cutoffMillis = deadlineCutoff.getTime();
    for (const task of deadlineCandidates) {
      const tid = task._id.toString();
      const existing = sources.get(tid);
      // past_deadline outranks missed_recurring; keep yesterday_plan otherwise.
      if (existing && existing.source === 'yesterday_plan') continue;
      if (excludedTaskIds.has(tid)) continue;
      const deadlineMillis = parseInt(task.deadline, 10);
      if (!Number.isFinite(deadlineMillis)) continue;
      if (deadlineMillis >= todayMillis) continue;
      if (deadlineMillis < cutoffMillis) continue;
      const daysOverdue = Math.floor((todayMillis - deadlineMillis) / (1000 * 60 * 60 * 24));
      sources.set(tid, { source: 'past_deadline', daysOverdue });
    }

    const taskIds = Array.from(sources.keys());
    if (taskIds.length === 0) {
      return res.json({ items: [] });
    }

    const populatedTasks = await Task.find({ _id: { $in: taskIds } })
      .populate('list', 'name type')
      .populate('owner', 'name image_url')
      .populate('assignees', 'name image_url');

    const items = populatedTasks.map((task) => {
      const meta = sources.get(task._id.toString());
      const item = { task: task.toObject(), source: meta.source };
      if (typeof meta.daysOverdue === 'number') item.daysOverdue = meta.daysOverdue;
      return item;
    });

    // Sort: source rank asc, then most-overdue first, then by title for stability.
    items.sort((a, b) => {
      const ra = ROLLOVER_SOURCE_RANK[a.source] ?? 99;
      const rb = ROLLOVER_SOURCE_RANK[b.source] ?? 99;
      if (ra !== rb) return ra - rb;
      const da = a.daysOverdue ?? 0;
      const db = b.daysOverdue ?? 0;
      if (da !== db) return db - da;
      return (a.task.title || '').localeCompare(b.task.title || '');
    });

    res.json({ items: items.slice(0, ROLLOVER_RESULT_LIMIT) });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRollover,
};
