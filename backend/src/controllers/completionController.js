const TaskCompletion = require('../models/TaskCompletion');
const Task = require('../models/Task');
const { hasRota, advanced, applyRotation } = require('../utils/rotation');
const { celebrateAfterDone } = require('../utils/circleCelebrations');

// Complete a task (create completion record)
const completeTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const userId = req.user._id;
    const { notes, metadata, skipped } = req.body;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check access
    const hasAccess =
      task.owner.toString() === userId.toString() ||
      task.assignees.some(a => a.toString() === userId.toString()) ||
      (hasRota(task) && task.rotation.members.some(m => m.toString() === userId.toString()));

    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Create completion record
    const completion = await TaskCompletion.create({
      task: taskId,
      user: userId,
      list: task.list,
      notes,
      metadata,
      skipped: skipped || false,
    });

    // A rota passes to the next person whoever did it (a swap still counts).
    if (hasRota(task)) {
      task.rotation = advanced(task.rotation);
      applyRotation(task);
      await task.save();
    }

    // For non-recurring tasks or messages, update task state
    if (task.list) {
      const List = require('../models/List');
      const list = await List.findById(task.list);
      if (list && list.type === 'shopping') {
        task.state = 'done';
        await task.save();
      }
    }

    if (!skipped) celebrateAfterDone(req.user, task.list);
    await completion.populate('user', 'name');
    res.status(201).json({ completion });
  } catch (error) {
    next(error);
  }
};

// Get completion history for a task
const getTaskHistory = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { limit = 10, offset = 0 } = req.query;
    const userId = req.user._id;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check access
    const hasAccess =
      task.owner.toString() === userId.toString() ||
      task.assignees.some(a => a.toString() === userId.toString());

    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const completions = await TaskCompletion.find({ task: taskId })
      .populate('user', 'name')
      .sort({ completedAt: -1 })
      .skip(parseInt(offset))
      .limit(parseInt(limit));

    const total = await TaskCompletion.countDocuments({ task: taskId });

    res.json({
      completions,
      total,
    });
  } catch (error) {
    next(error);
  }
};

// Get user's completion history (across all tasks)
const getUserHistory = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { startDate, endDate, limit = 50, offset = 0 } = req.query;

    const query = { user: userId };

    if (startDate || endDate) {
      query.completedAt = {};
      if (startDate) query.completedAt.$gte = new Date(startDate);
      if (endDate) query.completedAt.$lte = new Date(endDate);
    }

    const completions = await TaskCompletion.find(query)
      .populate('task', 'title')
      .populate('list', 'name type')
      .sort({ completedAt: -1 })
      .skip(parseInt(offset))
      .limit(parseInt(limit));

    const total = await TaskCompletion.countDocuments(query);

    res.json({ completions, total });
  } catch (error) {
    next(error);
  }
};

// Get completion stats for a task
const getTaskStats = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const userId = req.user._id;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const completionCount = await TaskCompletion.getCompletionCount(taskId);
    const skipCount = await TaskCompletion.countDocuments({ task: taskId, skipped: true });

    // Get last 7 days of completions
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentCompletions = await TaskCompletion.find({
      task: taskId,
      completedAt: { $gte: sevenDaysAgo },
    });

    // Calculate streak (consecutive days completed)
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    let streak = 0;
    let checkDate = new Date(today);

    while (true) {
      const dayStart = new Date(checkDate);
      const dayEnd = new Date(checkDate);
      dayEnd.setUTCHours(23, 59, 59, 999);

      const completedOnDay = await TaskCompletion.findOne({
        task: taskId,
        skipped: false,
        completedAt: { $gte: dayStart, $lte: dayEnd },
      });

      if (completedOnDay) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }

      // Limit streak calculation to 365 days
      if (streak >= 365) break;
    }

    res.json({
      taskId,
      completionCount,
      skipCount,
      streak,
      recentCompletions: recentCompletions.length,
    });
  } catch (error) {
    next(error);
  }
};

// Get summary stats for user
const getUserStats = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { period = 'week' } = req.query;

    let startDate = new Date();
    switch (period) {
      case 'day':
        startDate.setUTCHours(0, 0, 0, 0);
        break;
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case 'year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
    }

    const completions = await TaskCompletion.countDocuments({
      user: userId,
      completedAt: { $gte: startDate },
      skipped: false,
    });

    const skipped = await TaskCompletion.countDocuments({
      user: userId,
      completedAt: { $gte: startDate },
      skipped: true,
    });

    // Group by day
    const dailyStats = await TaskCompletion.aggregate([
      {
        $match: {
          user: userId,
          completedAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$completedAt' },
          },
          completed: {
            $sum: { $cond: [{ $eq: ['$skipped', false] }, 1, 0] },
          },
          skipped: {
            $sum: { $cond: [{ $eq: ['$skipped', true] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      period,
      totalCompleted: completions,
      totalSkipped: skipped,
      dailyStats,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  completeTask,
  getTaskHistory,
  getUserHistory,
  getTaskStats,
  getUserStats,
};
