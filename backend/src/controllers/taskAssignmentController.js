const Task = require('../models/Task');
const { getId } = require('../utils/taskAssignment');

// Accepting or declining a task someone assigned to you.

const acceptAssignment = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const userId = req.userId.toString();
    if (!task.assignees.some(a => getId(a) === userId)) {
      return res.status(403).json({ error: 'You are not an assignee of this task' });
    }

    if (task.assigneeStatus.get(userId) === 'accepted') {
      const populated = await Task.findById(task._id).populate('owner', 'name email image_url').populate('assignees', 'name email image_url');
      return res.json({ task: populated });
    }

    task.assigneeStatus.set(userId, 'accepted');
    await task.save();

    const Notification = require('../models/Notification');
    const notification = await Notification.findOne({
      recipient: req.userId,
      type: 'task_assigned',
      'invitation.taskId': task._id,
      'invitation.status': 'pending',
    });
    if (notification) await notification.acceptInvitation().catch(() => {});

    const updatedTask = await Task.findById(task._id)
      .populate('owner', 'name email image_url')
      .populate('assignees', 'name email image_url');
    res.json({ task: updatedTask });
  } catch (error) {
    next(error);
  }
};

const declineAssignment = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id).populate('owner', 'name email');
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const userId = req.userId.toString();
    if (!task.assignees.some(a => getId(a) === userId)) {
      return res.status(403).json({ error: 'You are not an assignee of this task' });
    }

    task.assigneeStatus.set(userId, 'declined');
    await task.save();

    const Notification = require('../models/Notification');
    const notification = await Notification.findOne({
      recipient: req.userId,
      type: 'task_assigned',
      'invitation.taskId': task._id,
      'invitation.status': 'pending',
    });
    if (notification) await notification.declineInvitation().catch(() => {});

    // Notify task owner
    const User = require('../models/User');
    const decliner = await User.findById(req.userId);
    const { createNotification } = require('../utils/notificationService');
    await createNotification({
      recipientId: getId(task.owner),
      type: 'task_assignment_declined',
      title: 'Assignment Declined',
      message: `${decliner.name} declined the assignment: "${task.title}"`,
      data: { taskId: task._id.toString(), declinedById: userId },
      actionType: 'view_task',
    }).catch(err => console.error('Error sending decline notification:', err));

    res.json({ message: 'Assignment declined' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  acceptAssignment,
  declineAssignment,
};
