const Task = require('../models/Task');
const List = require('../models/List');
const User = require('../models/User');

// Helper to check if two dates are on different days
const isDifferentDay = (date1, date2) => {
  if (!date1) return true;
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  return (
    d1.getFullYear() !== d2.getFullYear() ||
    d1.getMonth() !== d2.getMonth() ||
    d1.getDate() !== d2.getDate()
  );
};

// Get home page data
const getHomeData = async (req, res, next) => {
  try {
    const userId = req.userId;

    // Get user with default lists
    const user = await User.findById(userId)
      .populate('defaultTodoList')
      .populate('pinnedLists');

    // Check if we need to clean up completed tasks (remove_daily behavior)
    const now = new Date();
    const needsCleanup = isDifferentDay(user.lastActive, now);

    if (needsCleanup) {
      // Find all lists with remove_daily behavior that the user has access to
      const listsToCleanup = await List.find({
        $or: [
          { owner: userId },
          { members: userId },
        ],
        'settings.completionBehavior': 'remove_daily',
      });

      // Get the start of today (midnight)
      const startOfToday = new Date(now);
      startOfToday.setHours(0, 0, 0, 0);

      // Delete completed tasks from these lists that were completed before today
      for (const list of listsToCleanup) {
        await Task.deleteMany({
          list: list._id,
          state: 'done',
          updatedAt: { $lt: startOfToday },
        });
      }
    }

    // Always update user's lastActive timestamp
    user.lastActive = now;
    await user.save();

    // Get tasks from user's default todo list
    let todoListTasks = [];
    if (user.defaultTodoList) {
      todoListTasks = await Task.find({
        list: user.defaultTodoList._id,
        state: { $ne: 'done' }, // Only show non-completed tasks
      })
        .populate('owner', 'name email')
        .populate('assignees', 'name email')
        .populate('type', 'name format')
        .sort({ createdAt: -1 });
    }

    // Get pinned lists with their tasks
    const pinnedLists = [];

    for (const list of (user.pinnedLists || [])) {
      // Skip if this is the default todo list (already shown above)
      if (user.defaultTodoList && list._id.toString() === user.defaultTodoList._id.toString()) {
        continue;
      }

      const tasks = await Task.find({ list: list._id, archivedAt: null })
        .populate('owner', 'name email')
        .populate('assignees', 'name email')
        .populate('type', 'name format')
        .sort({ createdAt: -1 });

      pinnedLists.push({
        _id: list._id,
        name: list.name,
        type: list.type,
        color: list.color,
        tasks,
      });
    }

    res.json({
      todoList: user.defaultTodoList ? {
        _id: user.defaultTodoList._id,
        name: user.defaultTodoList.name,
        tasks: todoListTasks,
      } : null,
      pinnedLists,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getHomeData,
};
