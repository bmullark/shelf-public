const List = require('../models/List');
const Task = require('../models/Task');
const User = require('../models/User');
const { openedListsFor } = require('../utils/subLists');

// One-off list actions: reset a shopping list, pin to home, weekly target progress.

// Reset shopping list (uncheck all items)
const resetList = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const list = await List.findById(id);

    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    if (!list.hasAccess(userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (list.type !== 'shopping') {
      return res.status(400).json({ error: 'Only shopping lists can be reset' });
    }

    // Reset all tasks in the list to todo
    await Task.updateMany(
      { list: id },
      { state: 'todo' }
    );

    const tasks = await Task.find({ list: id });
    res.json({ message: 'List reset successfully', tasks });
  } catch (error) {
    next(error);
  }
};

// Pin/unpin list to home screen
const pinList = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const list = await List.findById(id);

    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    if (!list.hasAccess(userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const user = await User.findById(userId);
    const isPinned = user.pinnedLists.some(l => l.toString() === id);

    if (isPinned) {
      user.pinnedLists = user.pinnedLists.filter(l => l.toString() !== id);
    } else {
      user.pinnedLists.push(id);
    }

    await user.save();
    res.json({ pinned: !isPinned });
  } catch (error) {
    next(error);
  }
};

// Per-list weekly completion progress for lists where settings.weeklyQuota > 0.
// Week boundary: Sunday 00:00 UTC → next Sunday 00:00 UTC (matches WeeklyPlan).
const getQuotaStatus = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const WeeklyPlan = require('../models/WeeklyPlan');
    const TaskCompletion = require('../models/TaskCompletion');

    const weekStart = WeeklyPlan.getWeekStart(new Date());
    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);

    const quotaLists = await List.find({
      $or: [{ owner: userId }, { members: userId }],
      'settings.weeklyQuota': { $gt: 0 },
    }).select('name type color settings.weeklyQuota');

    if (quotaLists.length === 0) {
      return res.json({ weekStart, weekEnd, items: [] });
    }

    // A hobby's target also counts work in the lists its items open
    // ("Music ×2" ticks for any music project; "Gym ×2" for the programme).
    const opened = await openedListsFor(quotaLists.map((l) => l._id));

    const items = await Promise.all(
      quotaLists.map(async (list) => {
        const completedThisWeek = await TaskCompletion.countDocuments({
          user: userId,
          list: { $in: [list._id, ...(opened.get(String(list._id)) || [])] },
          skipped: { $ne: true },
          completedAt: { $gte: weekStart, $lt: weekEnd },
        });
        const quota = list.settings.weeklyQuota;
        return {
          list: { _id: list._id, name: list.name, type: list.type, color: list.color },
          quota,
          completedThisWeek,
          remaining: Math.max(quota - completedThisWeek, 0),
        };
      })
    );

    res.json({ weekStart, weekEnd, items });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  resetList,
  pinList,
  getQuotaStatus,
};
