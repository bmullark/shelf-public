const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { hashEmail, hashPhone } = require('../utils/contactHash');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/, 'Invalid email format'],
  },
  phone: {
    type: String,
    trim: true,
  },
  // SHA-256 digests of the normalised email/phone, used for privacy-preserving
  // contact discovery (POST /users/discover). Kept in sync by the pre-save hook
  // below; backfilled for existing users via scripts/backfillContactHashes.js.
  emailHash: {
    type: String,
    index: true,
    select: false,
  },
  phoneHash: {
    type: String,
    index: true,
    sparse: true,
    select: false,
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false, // Don't include password in queries by default
  },
  verified_email: {
    type: Boolean,
    default: false,
  },
  verified_phone: {
    type: Boolean,
    default: false,
  },
  image_url: {
    type: String,
    trim: true,
  },
  // 'coach' = personal trainer using the web trainer portal
  // (docs/features/trainer-portal.md). Set by coach signup or an admin, never by the user.
  role: {
    type: String,
    enum: ['member', 'coach'],
    default: 'member',
  },
  // Back-office staff (docs/features/admin-panel.md). Granted only by the
  // setAdmin CLI script; no API can set it.
  isAdmin: {
    type: Boolean,
    default: false,
  },
  // Seeded demo account (docs/development/personas.md). Set only by
  // scripts/seedPersonas.js; admins may impersonate these and nothing else.
  isPersona: {
    type: Boolean,
    default: false,
  },
  // Coach plan payment status. Payments aren't integrated yet: admins set `status`
  // by hand; provider fields are reserved for Stripe. Not enforced anywhere yet:
  // once payments ship, coaching access requires status trialing|active.
  subscription: {
    status: {
      type: String,
      enum: ['none', 'trialing', 'active', 'past_due', 'cancelled'],
      default: 'none',
    },
    provider: { type: String, enum: ['stripe', null], default: null },
    externalCustomerId: { type: String, default: null },
    currentPeriodEnd: { type: Date, default: null },
  },
  // Welcome wizard (docs/features/onboarding.md). `pending` is set only on new
  // accounts, so users who signed up before the wizard existed never see it.
  onboarding: {
    pending: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    useCases: [{ type: String, enum: ['training', 'household', 'shopping', 'tasks'] }],
  },
  // Set by an admin; a disabled account cannot sign in and its sessions are revoked.
  disabledAt: {
    type: Date,
    default: null,
  },
  // Deprecated: Keep for backward compatibility during migration
  groups: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
  }],
  // New: User's lists (shopping, workout, etc.)
  lists: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'List',
  }],
  contacts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  // Updated to reference List instead of Group
  pinnedLists: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'List',
  }],
  // Reference to user's default lists (created on signup)
  defaultTodoList: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'List',
  },
  defaultShoppingList: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'List',
  },
  refreshTokens: {
    type: [String],
    select: false,
    default: [],
  },
  lastActive: {
    type: Date,
    default: Date.now,
  },
  // Push notification tokens
  pushTokens: [{
    token: String,
    platform: {
      type: String,
      enum: ['ios', 'android', 'web'],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  }],
  // Notification preferences
  notificationPreferences: {
    // Plan reminders
    dailyPlanReminder: {
      enabled: { type: Boolean, default: true },
      time: { type: String, enum: ['morning', 'evening'], default: 'evening' },
      // morning = 7 AM, evening = 8 PM
    },
    weeklyPlanReminder: {
      enabled: { type: Boolean, default: true },
      time: { type: String, enum: ['sunday_evening', 'monday_morning'], default: 'sunday_evening' },
      // sunday_evening = Sunday 8 PM, monday_morning = Monday 7 AM
    },
    weekendPlanReminder: {
      enabled: { type: Boolean, default: false },
      time: { type: String, default: 'friday_evening' }, // Friday 6 PM
    },
    // Task notifications
    taskAssigned: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
    },
    taskStatusChanged: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: false },
      email: { type: Boolean, default: false },
    },
    taskCompleted: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
    },
    // Contact notifications
    contactInvitation: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
    },
    // Group notifications
    groupInvitation: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
    },
    groupAdded: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
    },
    // List notifications
    listShared: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      email: { type: Boolean, default: false },
    },
    sharedListActivity: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
    },
    // Circle (docs/features/circle.md)
    circleInvitation: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
    },
    cheerReceived: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: false },
    },
    planNoteReceived: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
    },
    nudgeReceived: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
    },
    circleCelebration: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: false },
    },
    circleRecap: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: false },
    },
  },
  // What the circle may send you, and when pushes stay quiet (docs/features/circle.md).
  circlePreferences: {
    receive: {
      cheers: { type: Boolean, default: true },
      planNotes: { type: Boolean, default: true },
      nudges: { type: Boolean, default: true },
      celebrations: { type: Boolean, default: true },
    },
    weeklyRecap: { type: Boolean, default: true },
    quietHours: {
      start: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/, default: '22:00' },
      end: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/, default: '07:00' },
    },
    timezone: { type: String, default: 'Europe/Amsterdam' },
    pausedUntil: { type: Date, default: null },
  },
}, {
  timestamps: true,
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Keep the contact-discovery digests in sync with email/phone.
userSchema.pre('save', function(next) {
  if (this.isModified('email')) {
    this.emailHash = hashEmail(this.email);
  }
  if (this.isModified('phone')) {
    this.phoneHash = hashPhone(this.phone) || undefined;
  }
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Transform output to remove sensitive fields
userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshTokens;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
