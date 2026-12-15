const Notification = require('../models/Notification');
const User = require('../models/User');
const { Expo } = require('expo-server-sdk');
const { getWeekStartDate, computeTargetWeekStart } = require('./reminderWeek');
const { sendNotificationEmail } = require('./emailService');

const expo = new Expo();

/**
 * Create and send a notification
 * @param {Object} options - Notification options
 * @param {String} options.recipientId - User ID to send notification to
 * @param {String} options.type - Notification type
 * @param {String} options.title - Notification title
 * @param {String} options.message - Notification message
 * @param {Object} options.data - Additional data (taskId, groupId, etc.)
 * @param {Boolean} options.actionRequired - Whether action is required
 * @param {String} options.actionType - Type of action required
 * @param {Object} options.invitation - Invitation data for group invites
 * @param {Date} options.expiresAt - When notification expires
 * @param {Boolean} options.quiet - In-app only, no push (e.g. the recipient's quiet hours)
 * @returns {Promise<Notification>}
 */
async function createNotification({
  recipientId,
  type,
  title,
  message,
  data = {},
  actionRequired = false,
  actionType = 'none',
  invitation = null,
  expiresAt = null,
  quiet = false,
}) {
  try {
    // Get user to check preferences
    const user = await User.findById(recipientId);
    if (!user) {
      throw new Error('Recipient not found');
    }

    // Determine which channels to use based on user preferences
    const prefs = getUserNotificationPreferences(user, type);

    // Create in-app notification
    const notification = await Notification.create({
      recipient: recipientId,
      type,
      title,
      message,
      data,
      actionRequired,
      actionType,
      invitation,
      expiresAt,
      sentVia: {
        inApp: prefs.inApp,
        push: false, // Will be set to true if push succeeds
        email: false, // Will be set to true if email succeeds
      },
    });

    // Send push notification if enabled
    if (prefs.push && !quiet && user.pushTokens && user.pushTokens.length > 0) {
      // The mobile push handler routes taps on `data.type`, so it must travel with the payload.
      await sendPushNotification(user.pushTokens, title, message, { ...data, type });
      notification.sentVia.push = true;
      await notification.save();
    }

    // Send email if enabled (no-op when RESEND_API_KEY is unset)
    if (prefs.email && user.email) {
      try {
        const result = await sendNotificationEmail({ to: user.email, title, message });
        if (!result?.skipped) {
          notification.sentVia.email = true;
          await notification.save();
        }
      } catch (error) {
        console.error('Error sending notification email:', error);
      }
    }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
}

/**
 * Get user notification preferences for a specific type
 */
function getUserNotificationPreferences(user, notificationType) {
  const prefs = user.notificationPreferences || {};

  // Map notification types to preference keys
  const prefMap = {
    daily_plan_reminder: 'dailyPlanReminder',
    weekly_plan_reminder: 'weeklyPlanReminder',
    weekend_plan_reminder: 'weekendPlanReminder',
    task_assigned: 'taskAssigned',
    task_assignment_declined: 'taskAssigned',
    task_completed: 'taskCompleted',
    task_status_changed: 'taskStatusChanged',
    group_invitation: 'groupInvitation',
    group_added: 'groupAdded',
    list_shared: 'listShared',
    list_activity_digest: 'sharedListActivity',
    contact_invitation: 'contactInvitation',
    programme_assigned: 'listShared',
    trainer_invitation: 'contactInvitation',
    circle_invitation: 'circleInvitation',
    cheer_received: 'cheerReceived',
    plan_note_received: 'planNoteReceived',
    nudge_received: 'nudgeReceived',
    circle_celebration: 'circleCelebration',
    circle_recap: 'circleRecap',
  };

  const prefKey = prefMap[notificationType];
  const userPref = prefs[prefKey] || {};

  // For plan reminders, just check if enabled
  if (notificationType.includes('plan_reminder')) {
    return {
      inApp: userPref.enabled !== false,
      push: userPref.enabled !== false,
      email: false,
    };
  }

  // For other notifications, check individual channel preferences
  return {
    inApp: userPref.inApp !== false,
    push: userPref.push !== false,
    email: userPref.email === true,
  };
}

/**
 * Send push notification using Expo
 */
async function sendPushNotification(pushTokens, title, message, data = {}) {
  const messages = [];

  for (const tokenObj of pushTokens) {
    const { token } = tokenObj;
    if (!Expo.isExpoPushToken(token)) {
      console.error(`Invalid Expo push token: ${token}`);
      continue;
    }
    messages.push({
      to: token,
      sound: 'default',
      title,
      body: message,
      data,
    });
  }

  if (messages.length === 0) return [];

  const chunks = expo.chunkPushNotifications(messages);
  const tickets = [];

  for (const chunk of chunks) {
    try {
      const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
      tickets.push(...ticketChunk);
    } catch (error) {
      console.error('Error sending push notification chunk:', error);
    }
  }

  return tickets;
}

/**
 * Create daily plan reminder notification
 */
async function sendDailyPlanReminder(userId, time = 'evening') {
  await Notification.deleteMany({ recipient: userId, type: 'daily_plan_reminder', read: false });
  const timeText = time === 'evening' ? 'tomorrow' : 'today';
  const target = new Date();
  if (time === 'evening') target.setDate(target.getDate() + 1);
  const targetDate = target.toISOString().split('T')[0];
  return createNotification({
    recipientId: userId,
    type: 'daily_plan_reminder',
    title: 'Plan Your Day',
    message: `Don't forget to plan your tasks for ${timeText}!`,
    data: { reminderTime: time, targetDate },
    actionRequired: true,
    actionType: 'create_plan',
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // Expires in 24 hours
  });
}

/**
 * Create weekly plan reminder notification
 */
async function sendWeeklyPlanReminder(userId, time = 'sunday_evening') {
  await Notification.deleteMany({ recipient: userId, type: 'weekly_plan_reminder', read: false });
  return createNotification({
    recipientId: userId,
    type: 'weekly_plan_reminder',
    title: 'Plan Your Week',
    message: 'Time to plan your upcoming week!',
    data: { reminderTime: time, targetWeekStartDate: computeTargetWeekStart(time) },
    actionRequired: true,
    actionType: 'create_plan',
    expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000), // Expires in 48 hours
  });
}

/**
 * Create weekend plan reminder notification
 */
async function sendWeekendPlanReminder(userId) {
  await Notification.deleteMany({ recipient: userId, type: 'weekend_plan_reminder', read: false });
  return createNotification({
    recipientId: userId,
    type: 'weekend_plan_reminder',
    title: 'Plan Your Weekend',
    message: 'Plan your weekend activities!',
    data: { targetWeekStartDate: getWeekStartDate() },
    actionRequired: true,
    actionType: 'create_plan',
    expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000), // Expires in 48 hours
  });
}

/**
 * Create task assigned notification (includes invitation payload for accept/decline)
 */
async function sendTaskAssignedNotification(userId, task, assignedBy) {
  return createNotification({
    recipientId: userId,
    type: 'task_assigned',
    title: 'New Task Assigned',
    message: `${assignedBy.name} assigned you: ${task.title}`,
    data: {
      taskId: task._id.toString(),
      assignedById: assignedBy._id.toString(),
    },
    actionRequired: true,
    actionType: 'accept_task_assignment',
    invitation: {
      taskId: task._id,
      invitedBy: assignedBy._id,
      status: 'pending',
    },
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
}

/**
 * Create task completed notification
 */
async function sendTaskCompletedNotification(userId, task, completedBy) {
  return createNotification({
    recipientId: userId,
    type: 'task_completed',
    title: 'Task Completed',
    message: `${completedBy.name} completed: ${task.title}`,
    data: {
      taskId: task._id,
      completedById: completedBy._id,
    },
    actionRequired: false,
    actionType: 'none',
  });
}

/**
 * Create task status changed notification
 */
async function sendTaskStatusChangedNotification(userId, task, changedBy, oldStatus, newStatus) {
  return createNotification({
    recipientId: userId,
    type: 'task_status_changed',
    title: 'Task Status Changed',
    message: `${changedBy.name} changed "${task.title}" from ${oldStatus} to ${newStatus}`,
    data: {
      taskId: task._id,
      changedById: changedBy._id,
      oldStatus,
      newStatus,
    },
    actionRequired: false,
    actionType: 'view_task',
  });
}

/**
 * Create group invitation notification
 */
async function sendGroupInvitationNotification(userId, group, invitedBy) {
  return createNotification({
    recipientId: userId,
    type: 'group_invitation',
    title: 'Group Invitation',
    message: `${invitedBy.name} invited you to join "${group.name}"`,
    data: {
      groupId: group._id,
      invitedById: invitedBy._id,
    },
    actionRequired: true,
    actionType: 'accept_group_invitation',
    invitation: {
      groupId: group._id,
      invitedBy: invitedBy._id,
      status: 'pending',
    },
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // Expires in 30 days
  });
}

/**
 * Create group added notification (when added directly without invitation)
 */
async function sendGroupAddedNotification(userId, group, addedBy) {
  return createNotification({
    recipientId: userId,
    type: 'group_added',
    title: 'Added to Group',
    message: `${addedBy.name} added you to "${group.name}"`,
    data: {
      groupId: group._id,
      addedById: addedBy._id,
    },
    actionRequired: false,
    actionType: 'none',
  });
}

/**
 * Create contact invitation notification (mutual-add request)
 */
async function sendContactInvitationNotification(recipientId, invitedBy) {
  return createNotification({
    recipientId,
    type: 'contact_invitation',
    title: 'Contact Request',
    message: `${invitedBy.name} would like to add you as a contact`,
    data: {
      invitedById: invitedBy._id,
    },
    actionRequired: true,
    actionType: 'accept_contact_invitation',
    invitation: {
      invitedBy: invitedBy._id,
      status: 'pending',
    },
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
}

/**
 * Create list shared notification (includes invitation payload for accept/decline)
 */
async function sendListSharedNotification(userId, list, sharedBy) {
  return createNotification({
    recipientId: userId,
    type: 'list_shared',
    title: list.type === 'event' ? 'Event invitation' : 'List Shared With You',
    message: list.type === 'event'
      ? `${sharedBy.name} invited you to "${list.name}"`
      : `${sharedBy.name} added you to "${list.name}"`,
    data: {
      listId: list._id.toString(),
      sharedById: sharedBy._id.toString(),
    },
    actionRequired: true,
    actionType: 'accept_list_invitation',
    invitation: {
      listId: list._id,
      invitedBy: sharedBy._id,
      status: 'pending',
    },
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
  });
}

/**
 * Create or update a list activity digest notification.
 * If an unread digest for this user+list exists within the last 15 minutes,
 * update its message count rather than creating a new one.
 */
async function sendListActivityNotification(userId, list, actor, eventType, taskTitle) {
  const DIGEST_WINDOW_MS = 15 * 60 * 1000;
  const windowStart = new Date(Date.now() - DIGEST_WINDOW_MS);

  const existing = await Notification.findOne({
    recipient: userId,
    type: 'list_activity_digest',
    'data.listId': list._id.toString(),
    read: false,
    createdAt: { $gte: windowStart },
  });

  if (existing) {
    const count = (existing.data.count || 1) + 1;
    const verb = eventType === 'task_added' ? 'added' : 'completed';
    existing.data = { ...existing.data, count };
    existing.message = `${count} updates on "${list.name}"`;
    existing.markModified('data');
    return existing.save();
  }

  const verb = eventType === 'task_added' ? 'added' : 'completed';
  const article = eventType === 'task_added' ? 'to' : 'in';
  return createNotification({
    recipientId: userId,
    type: 'list_activity_digest',
    title: list.name,
    message: `${actor.name} ${verb} "${taskTitle}" ${article} "${list.name}"`,
    data: {
      listId: list._id.toString(),
      count: 1,
    },
    actionRequired: false,
    actionType: 'view_list',
  });
}

/**
 * Mark notification as read
 */
async function markNotificationAsRead(notificationId) {
  const notification = await Notification.findById(notificationId);
  if (!notification) {
    throw new Error('Notification not found');
  }
  return notification.markAsRead();
}

/**
 * Mark all notifications as read for a user
 */
async function markAllNotificationsAsRead(userId) {
  return Notification.updateMany(
    { recipient: userId, read: false },
    { $set: { read: true } }
  );
}

/**
 * Get unread notification count
 */
async function getUnreadCount(userId) {
  return Notification.countDocuments({
    recipient: userId,
    read: false,
  });
}

/**
 * Delete old read notifications (cleanup)
 */
async function cleanupOldNotifications(daysOld = 30) {
  const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
  return Notification.deleteMany({
    read: true,
    createdAt: { $lt: cutoffDate },
  });
}

module.exports = {
  getWeekStartDate,
  computeTargetWeekStart,
  createNotification,
  sendPushNotification,
  sendDailyPlanReminder,
  sendWeeklyPlanReminder,
  sendWeekendPlanReminder,
  sendTaskAssignedNotification,
  sendTaskCompletedNotification,
  sendTaskStatusChangedNotification,
  sendGroupInvitationNotification,
  sendGroupAddedNotification,
  sendListSharedNotification,
  sendContactInvitationNotification,
  sendListActivityNotification,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getUnreadCount,
  cleanupOldNotifications,
};
