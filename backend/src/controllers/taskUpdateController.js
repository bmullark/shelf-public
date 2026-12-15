const Task = require('../models/Task');
const Logbook = require('../models/Logbook');
const List = require('../models/List');
const { canUpdateTask, taskPlacementError, checkOfError } = require('../utils/taskAccess');
const { applyRotation, rotationError } = require('../utils/rotation');
const { programmeEditAllowed, touchesStructure } = require('../utils/programmeAccess');
const { subListError } = require('../utils/subLists');
const { celebrateAfterDone } = require('../utils/circleCelebrations');
const {
  sendTaskAssignedNotification,
  sendTaskCompletedNotification,
  sendTaskStatusChangedNotification,
  sendListActivityNotification,
} = require('../utils/notificationService');
const { getId, checkAutoAccept } = require('../utils/taskAssignment');

// Updating a task: fields, state, assignees and the notifications they send.

// Update task
const updateTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check update permission
    if (!await canUpdateTask(task, req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    // Moving a task needs access to where it goes; an unchanged list or parent
    // re-sent by a form isn't a move (an assignee may not be on the list).
    const moved = (field) => req.body[field] && getId(req.body[field]) !== getId(task[field]);
    const placementProblem = await taskPlacementError(
      { list: moved('list') ? req.body.list : null, parent: moved('parent') ? req.body.parent : null },
      req.userId
    );
    if (placementProblem) {
      return res.status(403).json({ error: placementProblem });
    }
    if (touchesStructure(req.body) && (await programmeEditAllowed(task.list, req.userId)) === false) {
      return res.status(403).json({ error: 'This programme can’t be edited' });
    }

    // Track changes for notifications
    const oldState = task.state;
    const oldAssignees = task.assignees ? task.assignees.map(a => getId(a)) : [];

    const allowedUpdates = [
      'title',
      'description',
      'type',
      'assignees',
      'group',
      'list',
      'subList',
      'boardPinned',
      'hiddenFromCircle',
      'state',
      'deadline',
      'startTime',
      'recurring',
      'recurrence',
      'parent',
      'priority',
      'effort',
      'metadata',
      'sortOrder',
      'rotation',
      'checkOf',
    ];

    const linkProblem =
      (req.body.rotation !== undefined ? await rotationError(req.body.rotation, req.body.list ?? task.list) : null) ||
      (req.body.checkOf !== undefined ? await checkOfError(req.body.checkOf, req.userId) : null);
    if (linkProblem) {
      return res.status(400).json({ error: linkProblem });
    }

    if (req.body.subList !== undefined) {
      const subListProblem = await subListError(req.body.subList, req.userId, req.body.list ?? task.list);
      if (subListProblem) {
        return res.status(400).json({ error: subListProblem });
      }
    }

    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        task[field] = req.body[field];
      }
    });
    if (req.body.rotation) applyRotation(task);

    await task.save();

    // Get user for notification context
    const User = require('../models/User');
    const currentUser = await User.findById(req.userId);

    // Update assigneeStatus for changed assignee list
    if (req.body.assignees) {
      const newAssignees = task.assignees.map(a => getId(a));
      const addedAssignees = newAssignees.filter(a => !oldAssignees.includes(a));
      const removedAssignees = oldAssignees.filter(a => !newAssignees.includes(a));

      // Remove status entries for removed assignees
      for (const aid of removedAssignees) {
        task.assigneeStatus.delete(aid);
      }
      // Set status for newly added assignees (accepted for self / auto-accept group, pending otherwise)
      for (const aid of addedAssignees) {
        if (aid === req.userId.toString()) {
          task.assigneeStatus.set(aid, 'accepted');
        } else {
          const autoAccept = await checkAutoAccept(req.userId, aid);
          task.assigneeStatus.set(aid, autoAccept ? 'accepted' : 'pending');
        }
      }
      await task.save();

      // Notify newly added assignees only when not auto-accepted
      for (const assigneeId of addedAssignees) {
        if (assigneeId !== req.userId.toString() && task.assigneeStatus.get(assigneeId) === 'pending') {
          try {
            await sendTaskAssignedNotification(assigneeId, task, currentUser);
          } catch (error) {
            console.error('Error sending task assigned notification:', error);
          }
        }
      }
    }

    // Send notifications for state changes
    if (req.body.state && oldState !== task.state) {
      // Notify on completion
      if (task.state === 'done') {
        // Notify owner if someone else completed it
        if (task.owner.toString() !== req.userId.toString()) {
          try {
            await sendTaskCompletedNotification(task.owner, task, currentUser);
          } catch (error) {
            console.error('Error sending task completed notification:', error);
          }
        }

        // Notify other assignees
        if (task.assignees) {
          for (const assignee of task.assignees) {
            const assigneeId = getId(assignee);
            if (assigneeId !== req.userId.toString()) {
              try {
                await sendTaskCompletedNotification(assigneeId, task, currentUser);
              } catch (error) {
                console.error('Error sending task completed notification:', error);
              }
            }
          }
        }
      } else {
        // Notify on other state changes
        // Notify owner if someone else changed it
        if (task.owner.toString() !== req.userId.toString()) {
          try {
            await sendTaskStatusChangedNotification(task.owner, task, currentUser, oldState, task.state);
          } catch (error) {
            console.error('Error sending task status changed notification:', error);
          }
        }

        // Notify assignees
        if (task.assignees) {
          for (const assignee of task.assignees) {
            const assigneeId = getId(assignee);
            if (assigneeId !== req.userId.toString()) {
              try {
                await sendTaskStatusChangedNotification(assigneeId, task, currentUser, oldState, task.state);
              } catch (error) {
                console.error('Error sending task status changed notification:', error);
              }
            }
          }
        }
      }
    }

    if (req.body.state === 'done' && oldState !== 'done' && currentUser) celebrateAfterDone(currentUser, task.list);

    // Notify list members when a task is completed on a shared list
    if (req.body.state === 'done' && oldState !== 'done' && task.list) {
      try {
        const taskList = await List.findById(task.list).populate('owner', 'name');
        if (taskList && taskList.members && taskList.members.length > 0) {
          const actorId = req.userId.toString();
          const recipients = [taskList.owner._id.toString(), ...taskList.members.map(m => m.toString())]
            .filter((id, idx, arr) => arr.indexOf(id) === idx && id !== actorId);
          for (const recipientId of recipients) {
            try {
              await sendListActivityNotification(recipientId, taskList, currentUser, 'task_completed', task.title);
            } catch (error) {
              console.error('Error sending list activity notification:', error);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching list for activity notification:', error);
      }
    }

    // Create logbook entry
    await Logbook.create({
      task: task._id,
      user: req.userId,
      event: 'updated',
    });

    const updatedTask = await Task.findById(task._id)
      .populate('owner', 'name email')
      .populate('assignees', 'name email')
      .populate('group', 'name')
      .populate('list', 'name type')
      .populate('type', 'name format');

    res.json({ task: updatedTask });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  updateTask,
};
