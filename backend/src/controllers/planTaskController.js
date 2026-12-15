const DailyPlan = require('../models/DailyPlan');
const Task = require('../models/Task');
const List = require('../models/List');

// Task actions from the planning surface: add a whole list, push a deadline, close a task, search.

// Add all tasks from a list to today's plan
const addListToPlan = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { listId, date } = req.body;

    // Verify list exists and user has access
    const list = await List.findById(listId);
    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    if (!list.hasAccess(userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Handle reset behavior: reset all completed tasks to 'todo' if completionBehavior is 'reset'
    if (list.settings.completionBehavior === 'reset') {
      await Task.updateMany(
        { list: listId, state: 'done' },
        { state: 'todo' }
      );
    }

    // Get all incomplete tasks from the list
    const tasks = await Task.find({
      list: listId,
      isTemplate: { $ne: true },
      state: { $ne: 'done' },
    });

    // Get or create today's plan
    const plan = await DailyPlan.getOrCreateForDate(userId, date ? new Date(date) : new Date());
    const existingTaskIds = plan.items.map(i => i.task.toString());

    // Add tasks that aren't already in the plan
    let addedCount = 0;
    for (const task of tasks) {
      if (!existingTaskIds.includes(task._id.toString())) {
        await plan.addTask(task._id);
        addedCount++;
      }
    }

    await plan.populate({
      path: 'items.task',
      populate: [
        { path: 'list', select: 'name type' },
        { path: 'owner', select: 'name image_url' },
        { path: 'assignees', select: 'name image_url' }
      ]
    });

    // Filter out items where the task was deleted (task is null)
    plan.items = plan.items.filter(item => item.task !== null);
    if (plan.isModified('items')) {
      await plan.save();
    }

    res.json({ plan, addedCount, totalTasks: tasks.length });
  } catch (error) {
    next(error);
  }
};

// Push task deadline to tomorrow or next week
const pushTaskDeadline = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId } = req.params;
    const { action } = req.body; // 'tomorrow' or 'next_week'

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check if user owns or is assigned to the task
    const taskOwner = task.owner._id ? task.owner._id.toString() : task.owner.toString();
    const isAssignee = task.assignees.some(a => {
      const assigneeId = a._id ? a._id.toString() : a.toString();
      return assigneeId === userId.toString();
    });

    if (taskOwner !== userId.toString() && !isAssignee) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Calculate new deadline
    const now = new Date();
    let newDeadline;

    if (action === 'tomorrow') {
      newDeadline = new Date(now);
      newDeadline.setDate(newDeadline.getDate() + 1);
    } else if (action === 'next_week') {
      newDeadline = new Date(now);
      newDeadline.setDate(newDeadline.getDate() + 7);
    } else {
      return res.status(400).json({ error: 'Invalid action' });
    }

    task.deadline = newDeadline.getTime().toString();
    await task.save();

    // Remove from today's plan
    const todayPlan = await DailyPlan.getOrCreateForDate(userId);
    await todayPlan.removeTask(taskId);

    // Add to target date's plan
    const targetPlan = await DailyPlan.getOrCreateForDate(userId, newDeadline);
    await targetPlan.addTask(taskId);

    res.json({ task, message: `Task pushed to ${action}` });
  } catch (error) {
    next(error);
  }
};

// Close/archive a task
const closeTask = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId } = req.params;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check if user owns the task
    const taskOwner = task.owner._id ? task.owner._id.toString() : task.owner.toString();
    if (taskOwner !== userId.toString()) {
      return res.status(403).json({ error: 'Only the task owner can close tasks' });
    }

    task.state = 'done'; // Using 'done' as closed state
    await task.save();

    // Remove from today's plan
    const todayPlan = await DailyPlan.getOrCreateForDate(userId);
    await todayPlan.removeTask(taskId);

    res.json({ task, message: 'Task closed' });
  } catch (error) {
    next(error);
  }
};

// Search tasks and lists
const searchTasksAndLists = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { query } = req.query;

    if (!query || query.trim().length < 2) {
      return res.json({ tasks: [], lists: [] });
    }

    const searchRegex = new RegExp(query, 'i');

    // Search lists first
    const listsRaw = await List.find({
      $or: [{ owner: userId }, { members: userId }],
      name: searchRegex,
    })
      .limit(5)
      .select('name type settings')
      .sort({ updatedAt: -1 });

    // Reset tasks for lists with reset behavior
    for (const list of listsRaw) {
      if (list.settings.completionBehavior === 'reset') {
        await Task.updateMany(
          { list: list._id, state: 'done' },
          { state: 'todo' }
        );
      }
    }

    // Search tasks by title match
    const tasksByTitle = await Task.find({
      $or: [
        { assignees: userId },
        { owner: userId },
      ],
      title: searchRegex,
      state: { $ne: 'done' },
      isTemplate: { $ne: true },
    })
      .limit(10)
      .populate('list', 'name type')
      .sort({ updatedAt: -1 });

    // Get all incomplete tasks from matched lists
    const listIds = listsRaw.map(l => l._id);
    const tasksByList = await Task.find({
      list: { $in: listIds },
      state: { $ne: 'done' },
      isTemplate: { $ne: true },
    })
      .populate('list', 'name type')
      .sort({ updatedAt: -1 });

    // Combine and deduplicate tasks
    const taskMap = new Map();
    [...tasksByTitle, ...tasksByList].forEach(task => {
      taskMap.set(task._id.toString(), task);
    });
    const tasks = Array.from(taskMap.values());

    // Add task counts for each list
    const lists = await Promise.all(
      listsRaw.map(async (list) => {
        const taskCount = await Task.countDocuments({
          list: list._id,
          isTemplate: { $ne: true },
        });
        const incompleteCount = await Task.countDocuments({
          list: list._id,
          isTemplate: { $ne: true },
          state: { $ne: 'done' },
        });
        return {
          _id: list._id,
          name: list.name,
          type: list.type,
          taskCount,
          incompleteCount,
        };
      })
    );

    res.json({ tasks, lists });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addListToPlan,
  pushTaskDeadline,
  closeTask,
  searchTasksAndLists,
};
