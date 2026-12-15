const DailyPlan = require('../models/DailyPlan');
const Task = require('../models/Task');
const TaskCompletion = require('../models/TaskCompletion');
const { celebrateAfterDone } = require('../utils/circleCelebrations');

// Today's plan and the items on it (add, remove, reorder, status, confirm).

// Get today's plan (or create empty one)
const getTodayPlan = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const plan = await DailyPlan.getOrCreateForDate(userId);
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

    // Re-save if we removed any orphaned items
    if (plan.isModified('items')) {
      await plan.save();
    }

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Get plan for a specific date
const getPlanByDate = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { date } = req.params;

    const plan = await DailyPlan.getOrCreateForDate(userId, new Date(date));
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

    // Re-save if we removed any orphaned items
    if (plan.isModified('items')) {
      await plan.save();
    }

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Auto-populate today's plan with scheduled tasks
const autoPopulate = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { date } = req.body;

    const plan = await DailyPlan.autoPopulate(userId, date ? new Date(date) : new Date());

    // Filter out items where the task was deleted (task is null)
    plan.items = plan.items.filter(item => item.task !== null);
    if (plan.isModified('items')) {
      await plan.save();
    }

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Add a task to today's plan
const addTaskToPlan = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId, date } = req.body;

    // Verify user has access to the task
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const isOwnerOrAssignee =
      task.owner.toString() === userId.toString() ||
      task.assignees.some(a => a.toString() === userId.toString());

    if (!isOwnerOrAssignee) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const plan = await DailyPlan.getOrCreateForDate(userId, date ? new Date(date) : new Date());
    await plan.addTask(taskId);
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

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Remove a task from today's plan
const removeTaskFromPlan = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId } = req.params;
    const { date } = req.query;

    const plan = await DailyPlan.getOrCreateForDate(userId, date ? new Date(date) : new Date());
    await plan.removeTask(taskId);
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

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Update item status in plan
const updateItemStatus = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId } = req.params;
    const { status, notes, metadata, date } = req.body;

    let plan = await DailyPlan.getOrCreateForDate(userId, date ? new Date(date) : new Date());
    const updatedPlan = await plan.updateItemStatus(taskId, status);

    // If completed, create a TaskCompletion record
    if (status === 'completed') {
      const task = await Task.findById(taskId);
      if (task) {
        await TaskCompletion.create({
          task: taskId,
          user: userId,
          list: task.list,
          notes,
          metadata,
        });
      }
      celebrateAfterDone(req.user, task?.list);
    }

    // Reload the plan from database and populate
    plan = await DailyPlan.findById(updatedPlan._id).populate({
      path: 'items.task',
      populate: [
        { path: 'list', select: 'name type' },
        { path: 'owner', select: 'name image_url' },
        { path: 'assignees', select: 'name image_url' }
      ]
    });

    // Filter out items where the task was deleted (task is null)
    plan.items = plan.items.filter(item => item.task !== null);

    // Re-save if we removed any orphaned items
    if (plan.isModified('items')) {
      await plan.save();
    }

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Reorder items in the plan
const reorderItems = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { orderedTaskIds, date } = req.body;

    const plan = await DailyPlan.getOrCreateForDate(userId, date ? new Date(date) : new Date());
    await plan.reorderItems(orderedTaskIds);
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

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Confirm today's plan
const confirmPlan = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { date } = req.body;

    const plan = await DailyPlan.getOrCreateForDate(userId, date ? new Date(date) : new Date());
    await plan.confirmPlan();
    await plan.populate({
      path: 'items.task',
      populate: [
        { path: 'list', select: 'name type' },
        { path: 'owner', select: 'name image_url' },
        { path: 'assignees', select: 'name image_url' }
      ]
    });

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTodayPlan,
  getPlanByDate,
  autoPopulate,
  addTaskToPlan,
  removeTaskFromPlan,
  updateItemStatus,
  reorderItems,
  confirmPlan,
};
