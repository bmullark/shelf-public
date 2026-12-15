const WeeklyPlan = require('../models/WeeklyPlan');
const Task = require('../models/Task');

// Get or create this week's plan
const getThisWeekPlan = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const plan = await WeeklyPlan.getOrCreateForWeek(userId);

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

// Get plan by date
const getPlanByDate = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { date } = req.query;

    const targetDate = date ? new Date(date) : new Date();
    const plan = await WeeklyPlan.getOrCreateForWeek(userId, targetDate);

    // Filter out items where the task was deleted
    plan.items = plan.items.filter(item => item.task !== null);
    if (plan.isModified('items')) {
      await plan.save();
    }

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Add task to weekly plan
const addTaskToPlan = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId, estimatedDay, date } = req.body;
    const DailyPlan = require('../models/DailyPlan');

    if (!taskId) {
      return res.status(400).json({ error: 'Task ID is required' });
    }

    // Verify task exists and user has access
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const targetDate = date ? new Date(date) : new Date();
    const plan = await WeeklyPlan.getOrCreateForWeek(userId, targetDate);

    // null/undefined estimatedDay = committed for the week with no specific day.
    const day = estimatedDay === undefined || estimatedDay === null ? null : estimatedDay;
    await plan.addTask(taskId, day);

    // If estimated day matches today, automatically add to daily plan
    const today = new Date();
    const todayDayOfWeek = today.getUTCDay();
    if (day !== null && day === todayDayOfWeek) {
      const dailyPlan = await DailyPlan.getOrCreateForDate(userId, today);
      // Check if task is already in daily plan
      const alreadyInDailyPlan = dailyPlan.items.some(item => {
        const itemTaskId = item.task._id ? item.task._id.toString() : item.task.toString();
        return itemTaskId === taskId.toString();
      });
      if (!alreadyInDailyPlan) {
        await dailyPlan.addTask(taskId);
      }
    }

    await plan.populate({
      path: 'items.task',
      populate: [
        { path: 'list', select: 'name type color' },
        { path: 'owner', select: 'name image_url' },
        { path: 'assignees', select: 'name image_url' }
      ]
    });

    // Filter out null tasks
    plan.items = plan.items.filter(item => item.task !== null);

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Remove task from weekly plan
const removeTaskFromPlan = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId } = req.body;

    const plan = await WeeklyPlan.getOrCreateForWeek(userId);
    await plan.removeTask(taskId);

    await plan.populate({
      path: 'items.task',
      populate: [
        { path: 'list', select: 'name type color' },
        { path: 'owner', select: 'name image_url' },
        { path: 'assignees', select: 'name image_url' }
      ]
    });

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Update item status
const updateItemStatus = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId, status } = req.body;

    const plan = await WeeklyPlan.getOrCreateForWeek(userId);
    await plan.updateItemStatus(taskId, status);

    await plan.populate({
      path: 'items.task',
      populate: [
        { path: 'list', select: 'name type color' },
        { path: 'owner', select: 'name image_url' },
        { path: 'assignees', select: 'name image_url' }
      ]
    });

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Update item estimated day
const updateItemEstimatedDay = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId, estimatedDay } = req.body;

    if (estimatedDay < 0 || estimatedDay > 6) {
      return res.status(400).json({ error: 'estimatedDay must be between 0 and 6' });
    }

    const plan = await WeeklyPlan.getOrCreateForWeek(userId);
    await plan.updateItemEstimatedDay(taskId, estimatedDay);

    await plan.populate({
      path: 'items.task',
      populate: [
        { path: 'list', select: 'name type color' },
        { path: 'owner', select: 'name image_url' },
        { path: 'assignees', select: 'name image_url' }
      ]
    });

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Reorder items
const reorderItems = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { orderedTaskIds } = req.body;

    const plan = await WeeklyPlan.getOrCreateForWeek(userId);
    await plan.reorder(orderedTaskIds);

    await plan.populate({
      path: 'items.task',
      populate: [
        { path: 'list', select: 'name type color' },
        { path: 'owner', select: 'name image_url' },
        { path: 'assignees', select: 'name image_url' }
      ]
    });

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Confirm weekly plan
const confirmPlan = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const plan = await WeeklyPlan.getOrCreateForWeek(userId);
    plan.userConfirmed = true;
    await plan.save();

    await plan.populate({
      path: 'items.task',
      populate: [
        { path: 'list', select: 'name type color' },
        { path: 'owner', select: 'name image_url' },
        { path: 'assignees', select: 'name image_url' }
      ]
    });

    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Replace the week's intentions ("gym x3", "call mum x2", a linked project)
const setIntentions = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { intentions, date } = req.body;

    const targetDate = date ? new Date(date) : new Date();
    const plan = await WeeklyPlan.getOrCreateForWeek(userId, targetDate);
    await plan.setIntentions(intentions || []);
    await plan.populate(WeeklyPlan.populateConfig);

    plan.items = plan.items.filter(item => item.task !== null);
    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Merge the week's capacity/context (energy, away, focus, sundayMode, notes)
const setCapacity = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { capacity, date } = req.body;

    const targetDate = date ? new Date(date) : new Date();
    const plan = await WeeklyPlan.getOrCreateForWeek(userId, targetDate);
    await plan.setCapacity(capacity || {});
    await plan.populate(WeeklyPlan.populateConfig);

    plan.items = plan.items.filter(item => item.task !== null);
    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Add a loose focus list for the week (a whole-list commitment).
const addFocusList = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { listId, date } = req.body;

    if (!listId) {
      return res.status(400).json({ error: 'List ID is required' });
    }

    const targetDate = date ? new Date(date) : new Date();
    const plan = await WeeklyPlan.getOrCreateForWeek(userId, targetDate);
    await plan.addFocusList(listId);
    await plan.populate(WeeklyPlan.populateConfig);

    plan.items = plan.items.filter(item => item.task !== null);
    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Remove a loose focus list for the week.
const removeFocusList = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { listId } = req.params;

    const plan = await WeeklyPlan.getOrCreateForWeek(userId);
    await plan.removeFocusList(listId);
    await plan.populate(WeeklyPlan.populateConfig);

    plan.items = plan.items.filter(item => item.task !== null);
    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// Get items for a specific day
const getItemsForDay = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { date } = req.query;

    const targetDate = date ? new Date(date) : new Date();
    const dayOfWeek = targetDate.getUTCDay();

    const plan = await WeeklyPlan.getOrCreateForWeek(userId, targetDate);

    await plan.populate({
      path: 'items.task',
      populate: [
        { path: 'list', select: 'name type color' },
        { path: 'owner', select: 'name image_url' },
        { path: 'assignees', select: 'name image_url' }
      ]
    });

    const itemsForDay = plan.getItemsForDay(dayOfWeek);

    res.json({ items: itemsForDay, dayOfWeek });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getThisWeekPlan,
  getPlanByDate,
  addTaskToPlan,
  removeTaskFromPlan,
  updateItemStatus,
  updateItemEstimatedDay,
  reorderItems,
  confirmPlan,
  setIntentions,
  setCapacity,
  addFocusList,
  removeFocusList,
  getItemsForDay,
};
