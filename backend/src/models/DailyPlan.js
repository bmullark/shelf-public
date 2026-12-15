const mongoose = require('mongoose');

const dailyPlanItemSchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['planned', 'in_progress', 'completed', 'skipped'],
      default: 'planned',
    },
    startedAt: Date,
    completedAt: Date,
    notes: String,
  },
  { _id: true }
);

const dailyPlanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    items: [dailyPlanItemSchema],
    userConfirmed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for user + date (unique per day per user)
dailyPlanSchema.index({ user: 1, date: 1 }, { unique: true });

// Helper to normalize date to midnight UTC
dailyPlanSchema.statics.normalizeDate = function(date) {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

// Get or create today's plan for a user
dailyPlanSchema.statics.getOrCreateForDate = async function(userId, date = new Date()) {
  const Task = mongoose.model('Task');
  const normalizedDate = this.normalizeDate(date);

  let plan = await this.findOne({ user: userId, date: normalizedDate })
    .populate({
      path: 'items.task',
      populate: [
        { path: 'list', select: 'name type' },
        { path: 'owner', select: 'name image_url' },
        { path: 'assignees', select: 'name image_url' }
      ]
    });

  if (!plan) {
    // Find tasks due today
    const startOfDay = new Date(normalizedDate);
    const endOfDay = new Date(normalizedDate);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const tasksDueToday = await Task.find({
      $or: [
        { assignees: userId },
        { owner: userId },
      ],
      deadline: {
        $gte: startOfDay.getTime().toString(),
        $lt: endOfDay.getTime().toString(),
      },
      state: { $ne: 'done' },
    });

    // Create plan with tasks due today
    const items = tasksDueToday.map((task, idx) => ({
      task: task._id,
      order: idx,
      status: 'planned',
    }));

    plan = await this.create({
      user: userId,
      date: normalizedDate,
      items,
      userConfirmed: false,
    });

    // Populate tasks
    plan = await this.findById(plan._id).populate({
      path: 'items.task',
      populate: { path: 'list', select: 'name type' }
    });
  }

  return plan;
};

// Auto-populate from scheduled tasks
dailyPlanSchema.statics.autoPopulate = async function(userId, date = new Date()) {
  const Task = mongoose.model('Task');
  const normalizedDate = this.normalizeDate(date);
  const dayOfWeek = normalizedDate.getUTCDay();
  const dayOfMonth = normalizedDate.getUTCDate();

  // Find tasks that should appear on this day
  const scheduledTasks = await Task.find({
    $or: [
      { assignees: userId },
      { owner: userId },
    ],
    'schedule.type': { $ne: 'none' },
    $or: [
      { 'schedule.type': 'daily' },
      {
        'schedule.type': 'weekly',
        'schedule.daysOfWeek': dayOfWeek,
      },
      {
        'schedule.type': 'monthly',
        'schedule.dayOfMonth': dayOfMonth,
      },
    ],
    // Only include if within date range
    $or: [
      { 'schedule.startDate': { $exists: false } },
      { 'schedule.startDate': { $lte: normalizedDate } },
    ],
    $or: [
      { 'schedule.endDate': { $exists: false } },
      { 'schedule.endDate': { $gte: normalizedDate } },
    ],
  });

  // Get or create plan
  let plan = await this.findOne({ user: userId, date: normalizedDate });

  if (!plan) {
    plan = new this({
      user: userId,
      date: normalizedDate,
      items: [],
    });
  }

  // Add tasks that aren't already in the plan
  const existingTaskIds = plan.items.map(i => i.task.toString());
  let order = plan.items.length;

  for (const task of scheduledTasks) {
    if (!existingTaskIds.includes(task._id.toString())) {
      plan.items.push({
        task: task._id,
        order: order++,
        status: 'planned',
      });
    }
  }

  await plan.save();
  return plan.populate({
    path: 'items.task',
    populate: [
      { path: 'list', select: 'name type' },
      { path: 'owner', select: 'name image_url' },
      { path: 'assignees', select: 'name image_url' }
    ]
  });
};

// Add a task to the plan
dailyPlanSchema.methods.addTask = async function(taskId) {
  const exists = this.items.some(i => {
    // Handle both populated (task is an object) and non-populated (task is ObjectId) cases
    const itemTaskId = i.task._id ? i.task._id.toString() : i.task.toString();
    return itemTaskId === taskId.toString();
  });
  if (exists) return this;

  this.items.push({
    task: taskId,
    order: this.items.length,
    status: 'planned',
  });

  this.markModified('items');
  return this.save();
};

// Remove a task from the plan
dailyPlanSchema.methods.removeTask = async function(taskId) {
  this.items = this.items.filter(i => {
    // Handle both populated (task is an object) and non-populated (task is ObjectId) cases
    const itemTaskId = i.task._id ? i.task._id.toString() : i.task.toString();
    return itemTaskId !== taskId.toString();
  });
  // Re-order remaining items
  this.items.forEach((item, idx) => {
    item.order = idx;
  });
  this.markModified('items');
  return this.save();
};

// Update item status
dailyPlanSchema.methods.updateItemStatus = async function(taskId, status) {
  const item = this.items.find(i => {
    // Handle both populated (task is an object) and non-populated (task is ObjectId) cases
    const itemTaskId = i.task._id ? i.task._id.toString() : i.task.toString();
    return itemTaskId === taskId.toString();
  });

  if (!item) return this;

  item.status = status;
  if (status === 'in_progress' && !item.startedAt) {
    item.startedAt = new Date();
  }
  if (status === 'completed' || status === 'skipped') {
    item.completedAt = new Date();
  }

  // Mark the items array as modified so Mongoose knows to save the changes
  this.markModified('items');

  return this.save();
};

// Reorder items
dailyPlanSchema.methods.reorderItems = async function(orderedTaskIds) {
  // Handle both populated (task is an object) and non-populated (task is ObjectId) cases
  const itemMap = new Map(this.items.map(i => {
    const itemTaskId = i.task._id ? i.task._id.toString() : i.task.toString();
    return [itemTaskId, i];
  }));

  this.items = orderedTaskIds.map((taskId, idx) => {
    const item = itemMap.get(taskId.toString());
    if (item) {
      item.order = idx;
      return item;
    }
    return null;
  }).filter(Boolean);

  this.markModified('items');
  return this.save();
};

// Confirm the plan
dailyPlanSchema.methods.confirmPlan = async function() {
  this.userConfirmed = true;
  return this.save();
};

module.exports = mongoose.model('DailyPlan', dailyPlanSchema);
