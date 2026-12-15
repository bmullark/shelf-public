const mongoose = require('mongoose');
const { LIST_TYPES, ATTENDANCE_STATUSES } = require('../config/listTypes');

const listSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    // Optional note shown under the header on the list's page.
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    type: {
      type: String,
      enum: LIST_TYPES,
      default: 'standard',
    },
    color: {
      type: Number,
      min: 1,
      default: 1,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    }],
    admins: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    }],
    settings: {
      allowMemberAdd: {
        type: Boolean,
        default: true,
      },
      autoResetOnComplete: {
        type: Boolean,
        default: false,
      },
      trackHistory: {
        type: Boolean,
        default: true,
      },
      defaultRecurrence: {
        type: String,
        enum: ['none', 'daily', 'weekly', 'monthly'],
        default: 'none',
      },
      completionBehavior: {
        type: String,
        enum: ['remove_daily', 'keep_visible', 'reset'],
        default: 'keep_visible',
      },
      // Per-week completion target (e.g. 3 for "JJ x3/week").
      // 0 = no quota. Used by `GET /lists/quota-status` and surfaced
      // on Home as "Weekly targets".
      weeklyQuota: {
        type: Number,
        min: 0,
        max: 21,
        default: 0,
      },
      // Workout-specific settings
      workout: {
        // 'programme' = explicit multi-session programme; absent/'session' = a
        // standalone session container (read by mobile WorkoutPhaseScreen).
        kind: {
          type: String,
          enum: ['programme', 'session'],
        },
        showRestTimers: {
          type: Boolean,
          default: true,
        },
        showTempo: {
          type: Boolean,
          default: true,
        },
        showRPE: {
          type: Boolean,
          default: true,
        },
        autoAdvanceOnSetComplete: {
          type: Boolean,
          default: false,
        },
        playRestEndSound: {
          type: Boolean,
          default: true,
        },
        defaultWeightUnit: {
          type: String,
          enum: ['kg', 'lbs'],
          default: 'kg',
        },
      },
    },
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      default: null,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    // Set on a list created inside an event (its shopping list, guest list, a
    // private to-do). It lives on the event overview, not in the Lists tab, and is
    // deleted or archived with the event (docs/features/events.md).
    parentList: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'List',
      default: null,
    },
    // Optional date the list is working toward (e.g. event date, project deadline).
    // Tasks on lists with a near-term deadline get boosted in plan suggestions.
    // For `type: 'event'` this is the moment the event happens (start time);
    // for `type: 'project'` it is the due-by deadline.
    deadline: {
      type: Date,
      default: null,
    },
    // Optional end for an `event` list (a trip Sat–Mon, a party 19:00–23:00).
    // The calendar shows the event on every day from `deadline` to `endsAt`.
    endsAt: {
      type: Date,
      default: null,
    },
    // Whether the `deadline` carries a time of day (false) or is just a date (true):
    // an all-day event, or a project due on a day rather than at a time.
    allDay: {
      type: Boolean,
      default: false,
    },
    // For `event` lists: each invited person's reply. Everyone on the event is a
    // member; declining removes them from `members` but keeps their row here so
    // organisers can see who can't make it (docs/features/events.md).
    attendance: [{
      _id: false,
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      status: { type: String, enum: ATTENDANCE_STATUSES, default: 'invited' },
      respondedAt: { type: Date, default: null },
    }],
    // List items with optional instructions
    items: [{
      task: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Task',
        required: true,
      },
      instruction: {
        type: String,
        trim: true,
        maxlength: 500,
      },
      order: {
        type: Number,
        default: 0,
      },
      addedAt: {
        type: Date,
        default: Date.now,
      },
    }],
    // Set on a trainer's per-client copy of a workout programme (see
    // docs/features/trainer-portal.md). Template programmes have no assignment.
    assignment: {
      sourceList: { type: mongoose.Schema.Types.ObjectId, ref: 'List', default: null },
      trainerClient: { type: mongoose.Schema.Types.ObjectId, ref: 'TrainerClient', default: null },
      client: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      assignedAt: { type: Date, default: null },
      // One 'current' programme per client; earlier ones become 'past'.
      status: { type: String, enum: ['current', 'past'], default: 'current' },
      endedAt: { type: Date, default: null },
      // The client may edit their copy (rename, add/remove sessions, change
      // exercises). Their edits never touch the trainer's template. Nothing sets
      // this to false yet; it's the switch for a future "lock this programme".
      clientCanEdit: { type: Boolean, default: true },
    },
    // Bug report tickets are mirrored as tasks on the one list with this set
    // (docs/features/bug-reports.md). Only scripts/supportTicketsList.js sets it;
    // it isn't editable through the API, and it only counts on an admin's list.
    receivesSupportTickets: {
      type: Boolean,
      default: false,
    },
    // Soft-delete: set when the list is archived. Archived lists are hidden from
    // queries but retained (along with their tasks + completion history) so a
    // programme can be restored or rebuilt later.
    archivedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for common queries
listSchema.index({ owner: 1 });
listSchema.index({ members: 1 });
listSchema.index({ type: 1 });
listSchema.index({ group: 1 });
listSchema.index({ parentList: 1 });
// Supports the calendar range query (dated lists in a from/to window).
listSchema.index({ deadline: 1 });
listSchema.index({ 'assignment.trainerClient': 1 });

// Virtual for tasks in this list
listSchema.virtual('tasks', {
  ref: 'Task',
  localField: '_id',
  foreignField: 'list',
});

// Ensure virtuals are included in JSON output
listSchema.set('toJSON', { virtuals: true });
listSchema.set('toObject', { virtuals: true });

// Helper to get ID from potentially populated field
const getId = (field) => {
  if (!field) return null;
  // If populated (has _id), return the _id, otherwise it's already an ObjectId
  return field._id ? field._id.toString() : field.toString();
};

// Check if user has access to list
listSchema.methods.hasAccess = function(userId) {
  const id = userId.toString();
  return (
    getId(this.owner) === id ||
    this.members.some(m => getId(m) === id)
  );
};

// Check if user is admin
listSchema.methods.isAdmin = function(userId) {
  const id = userId.toString();
  return (
    getId(this.owner) === id ||
    this.admins.some(a => getId(a) === id)
  );
};

// Check if user can add items (based on settings)
listSchema.methods.canAddItems = function(userId) {
  if (this.isAdmin(userId)) return true;
  return this.settings.allowMemberAdd && this.hasAccess(userId);
};

module.exports = mongoose.model('List', listSchema);
