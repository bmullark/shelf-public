const mongoose = require('mongoose');

const weeklyPlanItemSchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      required: true,
    },
    // 0 = Sunday, 1 = Monday, ..., 6 = Saturday. `null` = committed this week
    // with no specific day ("any day"); kept distinct from Sunday so unassigned
    // commitments don't wrongly land on Sunday.
    estimatedDay: {
      type: Number,
      min: 0,
      max: 6,
      default: null,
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

// A "how many times this week" intent. Either derived from a list's weekly
// quota (`fromQuota`, with `list` set) or a free-text one-off (`label`).
const weeklyIntentSchema = new mongoose.Schema(
  {
    list: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'List',
    },
    label: String,
    targetCount: {
      type: Number,
      min: 0,
      max: 21,
      default: 1,
    },
    fromQuota: {
      type: Boolean,
      default: false,
    },
    // For free-text priorities: the task created to make the priority trackable
    // and schedulable onto days.
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
    },
  },
  { _id: true }
);

// A loose weekly commitment to a whole list ("I'd like to get some of the
// wedding list done this week") without picking specific tasks. The daily
// planner uses these to prompt the user to pick a task from the list each day.
const weeklyFocusListSchema = new mongoose.Schema(
  {
    list: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'List',
      required: true,
    },
  },
  { _id: true }
);

// Lightweight, reflective capture of the week's shape. Recorded and echoed
// back; does not yet drive suggestion ranking.
const weeklyCapacitySchema = new mongoose.Schema(
  {
    energy: { type: String, enum: ['low', 'medium', 'high'] },
    away: { type: Boolean, default: false },
    // Focus chips, e.g. 'rest' · 'social' · 'save_money' · 'cook_more' · 'hobby' · 'project'.
    focus: [String],
    sundayMode: { type: String, enum: ['prep', 'rest', 'social'] },
    notes: String,
  },
  { _id: false }
);

const weeklyPlanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    weekStartDate: {
      type: Date,
      required: true,
    },
    intentions: [weeklyIntentSchema],
    focusLists: [weeklyFocusListSchema],
    capacity: {
      type: weeklyCapacitySchema,
      default: () => ({}),
    },
    items: [weeklyPlanItemSchema],
    userConfirmed: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for user + weekStartDate (unique per week per user)
weeklyPlanSchema.index({ user: 1, weekStartDate: 1 }, { unique: true });

// Helper to get start of week (Monday) from any date.
// Weeks run Monday -> Sunday. `estimatedDay` keeps the JS day-of-week
// convention (0 = Sunday ... 6 = Saturday) so day-of-week comparisons against
// `Date.getUTCDay()` elsewhere stay valid; only the week window changes.
weeklyPlanSchema.statics.getWeekStart = function(date = new Date()) {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = d.getUTCDate() - ((day + 6) % 7); // Adjust back to Monday
  d.setUTCDate(diff);
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

// Get week end (Sunday 23:59:59) from week start (Monday)
weeklyPlanSchema.statics.getWeekEnd = function(weekStart) {
  const d = new Date(weekStart);
  d.setUTCDate(d.getUTCDate() + 6);
  d.setUTCHours(23, 59, 59, 999);
  return d;
};

// Populate config shared across reads/writes: the task graph plus each
// intention's source list.
weeklyPlanSchema.statics.populateConfig = [
  {
    path: 'items.task',
    populate: [
      { path: 'list', select: 'name type color' },
      { path: 'owner', select: 'name image_url' },
      { path: 'assignees', select: 'name image_url' },
    ],
  },
  { path: 'intentions.list', select: 'name type color' },
  { path: 'intentions.task', select: 'title state list' },
  { path: 'focusLists.list', select: 'name type color deadline' },
];

// Seed a new week's intentions from the user's quota lists ("JJ x3/week"),
// snapshotting the target so per-week overrides don't mutate the list.
weeklyPlanSchema.statics.seedIntentionsFromQuota = async function(userId) {
  const List = require('./List');
  const quotaLists = await List.find({
    $or: [{ owner: userId }, { members: userId }],
    'settings.weeklyQuota': { $gt: 0 },
  }).select('name settings.weeklyQuota');

  return quotaLists.map((list) => ({
    list: list._id,
    targetCount: list.settings.weeklyQuota,
    fromQuota: true,
  }));
};

// Get or create week plan for a user
weeklyPlanSchema.statics.getOrCreateForWeek = async function(userId, date = new Date()) {
  const weekStartDate = this.getWeekStart(date);

  let plan = await this.findOne({ user: userId, weekStartDate }).populate(this.populateConfig);

  if (!plan) {
    const intentions = await this.seedIntentionsFromQuota(userId);
    plan = await this.create({
      user: userId,
      weekStartDate,
      intentions,
      items: [],
      userConfirmed: false,
    });

    plan = await this.findById(plan._id).populate(this.populateConfig);
  }

  return plan;
};

// Add a task to the weekly plan. `estimatedDay` null = committed for the week
// with no specific day.
weeklyPlanSchema.methods.addTask = async function(taskId, estimatedDay = null) {
  const exists = this.items.some(i => {
    const itemTaskId = i.task._id ? i.task._id.toString() : i.task.toString();
    return itemTaskId === taskId.toString();
  });
  if (exists) return this;

  this.items.push({
    task: taskId,
    estimatedDay,
    order: this.items.length,
    status: 'planned',
  });

  this.markModified('items');
  return this.save();
};

// Remove a task from the weekly plan
weeklyPlanSchema.methods.removeTask = async function(taskId) {
  this.items = this.items.filter(i => {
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
weeklyPlanSchema.methods.updateItemStatus = async function(taskId, status) {
  const item = this.items.find(i => {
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

  this.markModified('items');
  return this.save();
};

// Update estimated day for an item
weeklyPlanSchema.methods.updateItemEstimatedDay = async function(taskId, estimatedDay) {
  const item = this.items.find(i => {
    const itemTaskId = i.task._id ? i.task._id.toString() : i.task.toString();
    return itemTaskId === taskId.toString();
  });

  if (!item) return this;

  item.estimatedDay = estimatedDay;
  this.markModified('items');
  return this.save();
};

// Reorder items
weeklyPlanSchema.methods.reorder = async function(orderedTaskIds) {
  const newItems = [];
  orderedTaskIds.forEach((taskId, index) => {
    const item = this.items.find(i => {
      const itemTaskId = i.task._id ? i.task._id.toString() : i.task.toString();
      return itemTaskId === taskId.toString();
    });
    if (item) {
      item.order = index;
      newItems.push(item);
    }
  });

  this.items = newItems;
  this.markModified('items');
  return this.save();
};

// Normalize a raw intentions payload: drop entries with neither a list nor a
// non-empty label, trim labels, and clamp targetCount to [0, 21]. Pure.
weeklyPlanSchema.statics.normalizeIntentions = function(intentions = []) {
  return intentions
    .filter((i) => i && (i.list || (i.label && i.label.trim())))
    .map((i) => ({
      list: i.list || undefined,
      label: i.label ? i.label.trim() : undefined,
      targetCount: Math.min(Math.max(Number(i.targetCount ?? 1), 0), 21),
      fromQuota: Boolean(i.fromQuota),
      task: i.task || undefined,
    }));
};

// Replace the week's intentions. Each must reference a list or carry a label.
weeklyPlanSchema.methods.setIntentions = async function(intentions = []) {
  this.intentions = this.constructor.normalizeIntentions(intentions);
  this.markModified('intentions');
  return this.save();
};

// Add a loose focus list for the week (dedup by list id).
weeklyPlanSchema.methods.addFocusList = async function(listId) {
  const exists = this.focusLists.some((f) => {
    const fId = f.list._id ? f.list._id.toString() : f.list.toString();
    return fId === listId.toString();
  });
  if (exists) return this;

  this.focusLists.push({ list: listId });
  this.markModified('focusLists');
  return this.save();
};

// Remove a loose focus list for the week.
weeklyPlanSchema.methods.removeFocusList = async function(listId) {
  this.focusLists = this.focusLists.filter((f) => {
    const fId = f.list._id ? f.list._id.toString() : f.list.toString();
    return fId !== listId.toString();
  });
  this.markModified('focusLists');
  return this.save();
};

// Merge the provided capacity fields (partial update).
weeklyPlanSchema.methods.setCapacity = async function(capacity = {}) {
  this.capacity = { ...(this.capacity ? this.capacity.toObject() : {}), ...capacity };
  this.markModified('capacity');
  return this.save();
};

// Get items for a specific day of the week
weeklyPlanSchema.methods.getItemsForDay = function(dayOfWeek) {
  return this.items.filter(item => item.estimatedDay === dayOfWeek);
};

const WeeklyPlan = mongoose.model('WeeklyPlan', weeklyPlanSchema);

module.exports = WeeklyPlan;
