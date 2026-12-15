const mongoose = require('mongoose');
const { RSVP_STATUSES } = require('../config/rsvp');

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;

// Per-occurrence override, keyed by the occurrence's original local date.
const occurrenceExceptionSchema = new mongoose.Schema({
  date: { type: String, required: true, match: DATE_KEY },
  status: { type: String, enum: ['cancelled', 'moved'], required: true },
  newDate: { type: String, match: DATE_KEY },
  newStartTime: { type: String, match: HH_MM },
}, { _id: false });

// A guest's reply on a `guests` list. Written by an integration (e.g. an n8n
// workflow relaying a wedding RSVP form); `externalId` is the source system's id
// so repeated syncs update the same row.
const rsvpSchema = new mongoose.Schema({
  status: { type: String, enum: RSVP_STATUSES, default: 'pending' },
  externalId: { type: String, trim: true, maxlength: 200 },
  party: { type: String, trim: true, maxlength: 200, default: '' },
  dayAfter: { type: Boolean, default: false },
  dietary: { type: String, trim: true, maxlength: 500, default: '' },
  note: { type: String, trim: true, maxlength: 2000, default: '' },
  respondedAt: { type: Date, default: null },
}, { _id: false });

const eventScheduleSchema = new mongoose.Schema({
  daysOfWeek: {
    type: [{ type: Number, min: 0, max: 6 }],
    validate: [(v) => v.length > 0, 'At least one weekday is required'],
  },
  intervalWeeks: { type: Number, min: 1, max: 4, default: 1 },
  startTime: { type: String, required: true, match: HH_MM },
  durationMinutes: { type: Number, min: 5, max: 1440, default: 60 },
  timezone: { type: String, required: true },
  startDate: { type: String, required: true, match: DATE_KEY },
  endDate: { type: String, match: DATE_KEY, default: null },
  location: { type: String, trim: true, maxlength: 200 },
  exceptions: { type: [occurrenceExceptionSchema], default: [] },
}, { _id: false });

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  description: {
    type: String,
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters'],
  },
  type: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Type',
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Owner is required'],
  },
  assignees: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  // Per-assignee acceptance status keyed by userId string
  assigneeStatus: {
    type: Map,
    of: {
      type: String,
      enum: ['pending', 'accepted', 'declined'],
    },
    default: {},
  },
  // The list this task belongs to. Every list view and query reads this.
  list: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'List',
  },
  // The list this task opens (a sub-list), e.g. "Wedding website" on the wedding
  // event opens the website project. Hobby weekly targets count its completions.
  subList: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'List',
    default: null,
  },
  // A row that opens a list sits in the board column its items put it in, until someone
  // drags it: then its own `state` holds that column.
  boardPinned: {
    type: Boolean,
    default: false,
  },
  // Only the owner sees it, even on a shared list (e.g. a private packing list
  // linked from a group event). See utils/eventPeople.visibleTaskFilter.
  isPrivate: {
    type: Boolean,
    default: false,
  },
  // Left out of everything shared with the owner's circle, counts included
  // (docs/features/circle.md).
  hiddenFromCircle: {
    type: Boolean,
    default: false,
  },
  // Set on the task that mirrors a bug report ticket (utils/ticketTasks.js).
  ticket: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Ticket',
    default: null,
  },
  // Set on rows of a `guests` list: the guest's RSVP.
  rsvp: {
    type: rsvpSchema,
    default: undefined,
  },
  // Deprecated: Keep for backward compatibility during migration
  group: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
  },
  state: {
    type: String,
    enum: ['todo', 'in_progress', 'done'],
    default: 'todo',
  },
  deadline: {
    type: String, // Epoch string
  },
  startTime: {
    type: String, // Epoch string
  },
  // New: Template/Instance pattern
  isTemplate: {
    type: Boolean,
    default: false,
  },
  templateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
  },
  // Reference to ItemTemplate (task bank)
  templateRef: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ItemTemplate',
  },
  // New: Structured schedule (replaces recurring)
  schedule: {
    type: {
      type: String,
      enum: ['none', 'daily', 'weekly', 'monthly', 'custom'],
      default: 'none',
    },
    daysOfWeek: [Number], // 0-6 for weekly
    dayOfMonth: Number,   // For monthly
    startDate: Date,
    endDate: Date,
  },
  // Deprecated: Keep for backward compatibility
  recurring: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', null],
    default: null,
  },
  // New: Optional user-assigned priority
  priority: {
    type: Number,
    min: 1,
    max: 5,
  },
  // Effort in minutes (e.g., 15 = 15 minutes, 120 = 2 hours)
  effort: {
    type: Number,
    min: 1,
  },
  // Recurrence pattern for household/routine tasks
  recurrence: {
    type: String,
    enum: [
      'daily',
      'every-other-day',
      'weekly',
      'bi-weekly',
      'monthly',
      'quarterly',
      'bi-annually',
      'annually',
      null,
    ],
    default: null,
  },
  // Reference to the template this task was created from (for list bank tasks)
  listTemplateType: {
    type: String, // e.g., 'household-chores'
  },
  listTemplateTaskKey: {
    type: String, // e.g., 'clean_kitchen' - links back to template task
  },
  // New: Type-specific metadata
  metadata: {
    // Messages
    quantity: Number,
    unit: String,
    category: String,
    lastPrice: Number,

    // Workout items (basic - kept for backward compatibility)
    sets: Number,
    reps: Number,
    weight: Number,
    duration: Number,

    // Learning items
    targetMinutes: Number,
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
    },

    // Workout-specific metadata (detailed)
    workout: mongoose.Schema.Types.Mixed,

    // Trainer appointment: { trainerClient, durationMinutes, location, kind, notes }
    appointment: mongoose.Schema.Types.Mixed,
  },
  parent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
  },
  // Present ⇒ this task is a recurring, time-slotted event (a lesson, an
  // appointment, a focus block). Occurrences are expanded on read by
  // utils/eventOccurrences — see docs/features/recurring-events.md.
  eventSchedule: {
    type: eventScheduleSchema,
    default: null,
  },
  // Prep/related work for an event task (practice → lesson). Generic: any task
  // can point at any event task the user can see.
  linkedEvent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    default: null,
  },
  // A chore rota: whoever's turn it is is the sole assignee; completing it
  // passes the turn on (utils/rotation.js).
  rotation: {
    type: new mongoose.Schema({
      members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      turn: { type: Number, default: 0, min: 0 },
    }, { _id: false }),
    default: null,
  },
  // A check on someone else's task (a parent checking a child's homework).
  checkOf: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
    default: null,
  },
  sortOrder: {
    type: Number,
    default: 0,
  },
  // When set, the task is hidden from the rollover surface until this date.
  // Set by the rollover "dismiss" action (X button) to snooze for ~7 days.
  rolloverSnoozedUntil: {
    type: Date,
    default: null,
  },
  // Soft-delete: set when the task is archived (e.g. a deleted workout session).
  // Archived tasks are hidden from queries but kept so their completion history
  // survives and the session can be rebuilt later.
  archivedAt: {
    type: Date,
    default: null,
  },
}, {
  timestamps: true,
});

// Index for common queries
taskSchema.index({ owner: 1, state: 1, createdAt: -1 });
taskSchema.index({ assignees: 1 });
taskSchema.index({ group: 1 });
taskSchema.index({ list: 1 });
taskSchema.index({ 'schedule.type': 1 });
taskSchema.index({ isTemplate: 1 });
taskSchema.index({ linkedEvent: 1 });
taskSchema.index({ checkOf: 1 });
taskSchema.index({ ticket: 1 }, { sparse: true });
// One row per source guest on a guest list (integration upserts key on this).
taskSchema.index(
  { list: 1, 'rsvp.externalId': 1 },
  { unique: true, partialFilterExpression: { 'rsvp.externalId': { $type: 'string' } } }
);

// Virtual for completion history
taskSchema.virtual('completions', {
  ref: 'TaskCompletion',
  localField: '_id',
  foreignField: 'task',
});

// Method to check if task should appear on a given date
taskSchema.methods.shouldAppearOnDate = function(date) {
  if (!this.schedule || this.schedule.type === 'none') {
    return false;
  }

  const d = new Date(date);
  const dayOfWeek = d.getUTCDay();
  const dayOfMonth = d.getUTCDate();

  // Check date range
  if (this.schedule.startDate && d < this.schedule.startDate) {
    return false;
  }
  if (this.schedule.endDate && d > this.schedule.endDate) {
    return false;
  }

  switch (this.schedule.type) {
    case 'daily':
      return true;
    case 'weekly':
      return this.schedule.daysOfWeek?.includes(dayOfWeek);
    case 'monthly':
      return this.schedule.dayOfMonth === dayOfMonth;
    default:
      return false;
  }
};

module.exports = mongoose.model('Task', taskSchema);
