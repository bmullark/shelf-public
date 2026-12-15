const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'daily_plan_reminder',
        'weekly_plan_reminder',
        'weekend_plan_reminder',
        'task_assigned',
        'task_assignment_declined',
        'task_completed',
        'task_status_changed',
        'group_invitation',
        'group_added',
        'list_shared',
        'list_activity_digest',
        'contact_invitation',
        'programme_assigned',
        'trainer_invitation',
        'circle_invitation',
        'cheer_received',
        'plan_note_received',
        'nudge_received',
        'circle_celebration',
        'circle_recap',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
      // Can contain taskId, groupId, listId, invitationId, etc.
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
    actionRequired: {
      type: Boolean,
      default: false,
    },
    actionType: {
      type: String,
      enum: [
        'accept_group_invitation',
        'accept_contact_invitation',
        'accept_task_assignment',
        'accept_list_invitation',
        'view_task',
        'view_list',
        'view_invitation',
        'create_plan',
        'view_circle',
        'none',
      ],
      default: 'none',
    },
    // Invitation payload — used by group_invitation, contact_invitation,
    // task_assigned (when acceptance is required), and list_shared.
    invitation: {
      // For group_invitation
      groupId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Group',
      },
      // For task_assigned
      taskId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Task',
      },
      // For list_shared
      listId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'List',
      },
      invitedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      status: {
        type: String,
        enum: ['pending', 'accepted', 'declined'],
        default: 'pending',
      },
    },
    expiresAt: {
      type: Date,
      index: true,
    },
    sentVia: {
      inApp: { type: Boolean, default: true },
      push: { type: Boolean, default: false },
      email: { type: Boolean, default: false },
    },
  },
  {
    timestamps: true,
  }
);

// Index for efficient querying
notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Virtual for checking if notification is expired
notificationSchema.virtual('isExpired').get(function () {
  return this.expiresAt && this.expiresAt < new Date();
});

// Mark as read
notificationSchema.methods.markAsRead = async function () {
  this.read = true;
  return this.save();
};

const INVITATION_TYPES = ['group_invitation', 'contact_invitation', 'task_assigned', 'list_shared'];

// Accept any invitation-style notification (group, contact, task, list)
notificationSchema.methods.acceptInvitation = async function () {
  if (!INVITATION_TYPES.includes(this.type) || this.invitation?.status !== 'pending') {
    throw new Error('Invalid invitation');
  }
  this.invitation.status = 'accepted';
  this.actionRequired = false;
  this.read = true;
  return this.save();
};

// Decline any invitation-style notification
notificationSchema.methods.declineInvitation = async function () {
  if (!INVITATION_TYPES.includes(this.type) || this.invitation?.status !== 'pending') {
    throw new Error('Invalid invitation');
  }
  this.invitation.status = 'declined';
  this.actionRequired = false;
  this.read = true;
  return this.save();
};

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
