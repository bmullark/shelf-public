const Notification = require('../models/Notification');
const Group = require('../models/Group');
const User = require('../models/User');
const { getUnreadCount } = require('../utils/notificationService');
const { respondToEvent } = require('../utils/eventPeople');

/**
 * Get all notifications for the authenticated user
 */
exports.getNotifications = async (req, res) => {
  try {
    const { limit = 50, skip = 0, unreadOnly = false } = req.query;

    const query = { recipient: req.user._id };
    if (unreadOnly === 'true') {
      query.read = false;
    }

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip))
      .populate('invitation.invitedBy', 'name email image_url')
      .populate('invitation.groupId', 'name');

    const total = await Notification.countDocuments(query);
    const unreadCount = await getUnreadCount(req.user._id);

    res.json({
      notifications,
      pagination: {
        total,
        limit: parseInt(limit),
        skip: parseInt(skip),
        hasMore: total > parseInt(skip) + parseInt(limit),
      },
      unreadCount,
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
};

/**
 * Get unread notification count
 */
exports.getUnreadCount = async (req, res) => {
  try {
    const count = await getUnreadCount(req.user._id);
    res.json({ count });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ error: 'Failed to fetch unread count' });
  }
};

/**
 * Mark notification as read
 */
exports.markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findOneAndDelete({
      _id: notificationId,
      recipient: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    const unreadCount = await getUnreadCount(req.user._id);

    res.json({
      notification,
      unreadCount,
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
};

/**
 * Mark all notifications as read
 */
exports.markAllAsRead = async (req, res) => {
  try {
    await Notification.deleteMany({ recipient: req.user._id });

    res.json({
      message: 'All notifications dismissed',
      unreadCount: 0,
    });
  } catch (error) {
    console.error('Error dismissing all notifications:', error);
    res.status(500).json({ error: 'Failed to dismiss all notifications' });
  }
};

/**
 * Delete a notification
 */
exports.deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findOneAndDelete({
      _id: notificationId,
      recipient: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' });
    }

    const unreadCount = await getUnreadCount(req.user._id);

    res.json({
      message: 'Notification deleted',
      unreadCount,
    });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ error: 'Failed to delete notification' });
  }
};

/**
 * Accept group invitation
 */
exports.acceptGroupInvitation = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findOne({
      _id: notificationId,
      recipient: req.user._id,
      type: 'group_invitation',
    });

    if (!notification) {
      return res.status(404).json({ error: 'Invitation not found' });
    }

    if (notification.invitation.status !== 'pending') {
      return res.status(400).json({ error: 'Invitation already processed' });
    }

    // Add user to group
    const group = await Group.findById(notification.invitation.groupId);
    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Check if user is already in the group
    if (group.users.includes(req.user._id)) {
      await notification.acceptInvitation();
      return res.json({
        message: 'You are already a member of this group',
        notification,
        group,
      });
    }

    // Add user to group
    group.users.push(req.user._id);
    await group.save();

    // Mark invitation as accepted
    await notification.acceptInvitation();

    const unreadCount = await getUnreadCount(req.user._id);

    res.json({
      message: 'Invitation accepted',
      notification,
      group,
      unreadCount,
    });
  } catch (error) {
    console.error('Error accepting invitation:', error);
    res.status(500).json({ error: 'Failed to accept invitation' });
  }
};

/**
 * Decline group invitation
 */
exports.declineGroupInvitation = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findOne({
      _id: notificationId,
      recipient: req.user._id,
      type: 'group_invitation',
    });

    if (!notification) {
      return res.status(404).json({ error: 'Invitation not found' });
    }

    if (notification.invitation.status !== 'pending') {
      return res.status(400).json({ error: 'Invitation already processed' });
    }

    await notification.declineInvitation();

    const unreadCount = await getUnreadCount(req.user._id);

    res.json({
      message: 'Invitation declined',
      notification,
      unreadCount,
    });
  } catch (error) {
    console.error('Error declining invitation:', error);
    res.status(500).json({ error: 'Failed to decline invitation' });
  }
};

/**
 * Accept contact invitation — adds both users to each other's contacts list
 */
exports.acceptContactInvitation = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findOne({
      _id: notificationId,
      recipient: req.user._id,
      type: 'contact_invitation',
    });

    if (!notification) {
      return res.status(404).json({ error: 'Invitation not found' });
    }

    if (notification.invitation?.status !== 'pending') {
      return res.status(400).json({ error: 'Invitation already processed' });
    }

    const inviterId = notification.invitation.invitedBy;
    const [me, inviter] = await Promise.all([
      User.findById(req.user._id),
      User.findById(inviterId),
    ]);

    if (!inviter) {
      return res.status(404).json({ error: 'Inviter no longer exists' });
    }

    // Mutual add — idempotent
    if (!me.contacts.some((id) => id.toString() === inviterId.toString())) {
      me.contacts.push(inviterId);
      await me.save();
    }
    if (!inviter.contacts.some((id) => id.toString() === req.user._id.toString())) {
      inviter.contacts.push(req.user._id);
      await inviter.save();
    }

    await notification.acceptInvitation();
    const unreadCount = await getUnreadCount(req.user._id);

    res.json({
      message: 'Contact request accepted',
      notification,
      unreadCount,
    });
  } catch (error) {
    console.error('Error accepting contact invitation:', error);
    res.status(500).json({ error: 'Failed to accept contact invitation' });
  }
};

/**
 * Decline contact invitation
 */
exports.declineContactInvitation = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findOne({
      _id: notificationId,
      recipient: req.user._id,
      type: 'contact_invitation',
    });

    if (!notification) {
      return res.status(404).json({ error: 'Invitation not found' });
    }

    if (notification.invitation?.status !== 'pending') {
      return res.status(400).json({ error: 'Invitation already processed' });
    }

    await notification.declineInvitation();
    const unreadCount = await getUnreadCount(req.user._id);

    res.json({
      message: 'Contact request declined',
      notification,
      unreadCount,
    });
  } catch (error) {
    console.error('Error declining contact invitation:', error);
    res.status(500).json({ error: 'Failed to decline contact invitation' });
  }
};

/**
 * Accept list invitation — user stays as member (already added when list_shared was sent)
 */
exports.acceptListInvitation = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const notification = await Notification.findOne({
      _id: notificationId,
      recipient: req.user._id,
      type: 'list_shared',
    });
    if (!notification) return res.status(404).json({ error: 'Invitation not found' });
    if (notification.invitation?.status !== 'pending') return res.status(400).json({ error: 'Invitation already processed' });

    const List = require('../models/List');
    const event = await List.findOne({ _id: notification.invitation?.listId, type: 'event', members: req.user._id });
    if (event) await respondToEvent(event, req.user._id, 'going');

    await notification.acceptInvitation();
    const unreadCount = await getUnreadCount(req.user._id);
    res.json({ message: 'List invitation accepted', unreadCount });
  } catch (error) {
    console.error('Error accepting list invitation:', error);
    res.status(500).json({ error: 'Failed to accept list invitation' });
  }
};

/**
 * Decline list invitation — removes user from list members
 */
exports.declineListInvitation = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const notification = await Notification.findOne({
      _id: notificationId,
      recipient: req.user._id,
      type: 'list_shared',
    });
    if (!notification) return res.status(404).json({ error: 'Invitation not found' });
    if (notification.invitation?.status !== 'pending') return res.status(400).json({ error: 'Invitation already processed' });

    const List = require('../models/List');
    const list = notification.invitation?.listId ? await List.findById(notification.invitation.listId) : null;
    if (list?.type === 'event') {
      await respondToEvent(list, req.user._id, 'declined');
    } else if (list) {
      await List.findByIdAndUpdate(list._id, { $pull: { members: req.user._id, admins: req.user._id } });
    }

    await notification.declineInvitation();
    const unreadCount = await getUnreadCount(req.user._id);
    res.json({ message: 'List invitation declined', unreadCount });
  } catch (error) {
    console.error('Error declining list invitation:', error);
    res.status(500).json({ error: 'Failed to decline list invitation' });
  }
};

/**
 * Register push notification token
 */
exports.registerPushToken = async (req, res) => {
  try {
    const { token, platform } = req.body;

    if (!token || !platform) {
      return res.status(400).json({ error: 'Token and platform are required' });
    }

    const user = req.user;

    // Check if token already exists
    const existingToken = user.pushTokens?.find((t) => t.token === token);

    if (!existingToken) {
      // Add new token
      if (!user.pushTokens) {
        user.pushTokens = [];
      }
      user.pushTokens.push({
        token,
        platform,
        createdAt: new Date(),
      });
      await user.save();
    }

    res.json({
      message: 'Push token registered',
      token,
    });
  } catch (error) {
    console.error('Error registering push token:', error);
    res.status(500).json({ error: 'Failed to register push token' });
  }
};

/**
 * Unregister push notification token
 */
exports.unregisterPushToken = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Token is required' });
    }

    const user = req.user;

    if (user.pushTokens) {
      user.pushTokens = user.pushTokens.filter((t) => t.token !== token);
      await user.save();
    }

    res.json({
      message: 'Push token unregistered',
    });
  } catch (error) {
    console.error('Error unregistering push token:', error);
    res.status(500).json({ error: 'Failed to unregister push token' });
  }
};

/**
 * Update notification preferences
 */
exports.updatePreferences = async (req, res) => {
  try {
    const user = req.user;
    const { preferences } = req.body;

    if (!preferences) {
      return res.status(400).json({ error: 'Preferences are required' });
    }

    // Merge preferences
    user.notificationPreferences = {
      ...user.notificationPreferences,
      ...preferences,
    };

    await user.save();

    res.json({
      message: 'Preferences updated',
      preferences: user.notificationPreferences,
    });
  } catch (error) {
    console.error('Error updating preferences:', error);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
};

/**
 * Get notification preferences
 */
exports.getPreferences = async (req, res) => {
  try {
    res.json({
      preferences: req.user.notificationPreferences || {},
    });
  } catch (error) {
    console.error('Error fetching preferences:', error);
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
};
