const Task = require('../models/Task');
const Group = require('../models/Group');
const Logbook = require('../models/Logbook');
const List = require('../models/List');
const { canReadTask, taskPlacementError, checkOfError } = require('../utils/taskAccess');
const { applyRotation, rotationError } = require('../utils/rotation');
const { subListError, attachSubLists } = require('../utils/subLists');
const { programmeEditAllowed } = require('../utils/programmeAccess');
const { buildTaskListQuery } = require('../utils/taskListQuery');
const { sendTaskAssignedNotification, sendListActivityNotification } = require('../utils/notificationService');
const { checkAutoAccept } = require('../utils/taskAssignment');

// Tasks: create and read (all / one).

// Create task
const createTask = async (req, res, next) => {
  try {
    const {
      title,
      description,
      type,
      assignees,
      group,
      list,
      subList,
      state,
      deadline,
      startTime,
      recurring,
      recurrence,
      parent,
      priority,
      effort,
      items,
      metadata,
      templateRef,  // Reference to ItemTemplate
      sortOrder,
      rotation,
      checkOf,
    } = req.body;

    let taskListId = list;
    let itemsToCreate = null;

    // If this is a list-type task with items, prepare to create them after the parent task
    if (items && items.length > 0 && type) {
      const Type = require('../models/Type');
      const List = require('../models/List');

      const taskType = await Type.findById(type);
      if (taskType && taskType.format.endsWith('-list')) {
        // Determine list type from task type format
        const listType = taskType.format.replace('-list', ''); // 'workout-list' -> 'workout', 'shopping-list' -> 'shopping'

        // Create a new list for this task
        const taskList = await List.create({
          name: `${title} - Items`,
          type: listType,
          owner: req.userId,
          members: assignees || [req.userId],
          admins: [req.userId],
          isDefault: false,
          items: [], // Will populate after creating tasks
          settings: {
            allowMemberAdd: false,
            autoResetOnComplete: false,
            trackHistory: true,
          },
        });

        taskListId = taskList._id;
        itemsToCreate = { items, taskList };
      }
    }

    const subListProblem = await subListError(subList, req.userId, taskListId);
    if (subListProblem) {
      return res.status(400).json({ error: subListProblem });
    }
    const placementProblem = await taskPlacementError({ list: taskListId, parent }, req.userId);
    if (placementProblem) {
      return res.status(403).json({ error: placementProblem });
    }
    if ((await programmeEditAllowed(taskListId, req.userId)) === false) {
      return res.status(403).json({ error: 'This programme can’t be edited' });
    }
    const linkProblem = (await rotationError(rotation, taskListId)) || (await checkOfError(checkOf, req.userId));
    if (linkProblem) {
      return res.status(400).json({ error: linkProblem });
    }

    // Initialise assigneeStatus: owner accepted; others pending unless auto-accept group
    const initialAssigneeStatus = {};
    const resolvedAssignees = assignees && assignees.length > 0 ? assignees : [req.userId];
    for (const aid of resolvedAssignees) {
      const aidStr = aid.toString();
      if (aidStr === req.userId.toString()) {
        initialAssigneeStatus[aidStr] = 'accepted';
      } else {
        const autoAccept = await checkAutoAccept(req.userId, aidStr);
        initialAssigneeStatus[aidStr] = autoAccept ? 'accepted' : 'pending';
      }
    }

    const task = new Task({
      title,
      description,
      type,
      owner: req.userId,
      assignees: resolvedAssignees,
      assigneeStatus: initialAssigneeStatus,
      group,
      list: taskListId,
      subList: subList || null,
      state: state || 'todo',
      deadline,
      startTime,
      recurring,
      recurrence,
      parent,
      priority,
      effort,
      metadata,
      templateRef,  // Link to ItemTemplate if created from template
      ...(Number.isInteger(sortOrder) ? { sortOrder } : {}),
      rotation: rotation || null,
      checkOf: checkOf || null,
    });
    applyRotation(task);

    // If created from template, increment template usage count
    if (templateRef) {
      const ItemTemplate = require('../models/ItemTemplate');
      const template = await ItemTemplate.findById(templateRef);
      if (template) {
        await template.incrementUsage();
      }
    }

    await task.save();

    // Create child tasks from items if needed (after parent task is created)
    if (itemsToCreate) {
      const { items: itemsList, taskList } = itemsToCreate;
      const listItems = [];

      for (let i = 0; i < itemsList.length; i++) {
        const itemData = itemsList[i];
        const itemId = typeof itemData === 'string' ? itemData : itemData.id;
        const instruction = typeof itemData === 'object' ? itemData.instruction : '';

        const itemTemplate = await Task.findById(itemId);
        if (itemTemplate) {
          const itemTask = await Task.create({
            title: itemTemplate.title,
            description: itemTemplate.description,
            type: itemTemplate.type,
            owner: req.userId,
            assignees: assignees || [req.userId],
            list: taskList._id,
            parent: task._id, // Set parent to the workout day task
            state: 'todo',
            metadata: itemTemplate.metadata,
            templateId: itemTemplate._id,
          });

          listItems.push({
            task: itemTask._id,
            instruction: instruction || '',
            order: i,
            addedAt: new Date(),
          });
        }
      }

      // Update the list with items
      taskList.items = listItems;
      await taskList.save();
    }

    // Create logbook entry
    await Logbook.create({
      task: task._id,
      user: req.userId,
      event: 'created',
    });

    const populatedTask = await Task.findById(task._id)
      .populate('owner', 'name email')
      .populate('assignees', 'name email')
      .populate('group', 'name')
      .populate('list', 'name type')
      .populate('type', 'name format itemType');

    const User = require('../models/User');
    const currentUser = await User.findById(req.userId);

    // Send notifications to assignees only when they are pending (not auto-accepted)
    if (assignees && assignees.length > 0) {
      for (const assigneeId of assignees) {
        const aidStr = assigneeId.toString();
        if (aidStr !== req.userId.toString() && initialAssigneeStatus[aidStr] === 'pending') {
          try {
            await sendTaskAssignedNotification(aidStr, populatedTask, currentUser);
          } catch (error) {
            console.error('Error sending task assigned notification:', error);
          }
        }
      }
    }

    // Notify other list members when a task is added to a shared list
    if (taskListId) {
      try {
        const taskList = await List.findById(taskListId).populate('owner', 'name');
        if (taskList && taskList.members && taskList.members.length > 0) {
          const actorId = req.userId.toString();
          const recipients = [taskList.owner._id.toString(), ...taskList.members.map(m => m.toString())]
            .filter((id, idx, arr) => arr.indexOf(id) === idx && id !== actorId);
          for (const recipientId of recipients) {
            try {
              await sendListActivityNotification(recipientId, taskList, currentUser, 'task_added', populatedTask.title);
            } catch (error) {
              console.error('Error sending list activity notification:', error);
            }
          }
        }
      } catch (error) {
        console.error('Error fetching list for activity notification:', error);
      }
    }

    res.status(201).json({ task: populatedTask });
  } catch (error) {
    next(error);
  }
};

// Get all tasks user can access
const getTasks = async (req, res, next) => {
  try {
    const { state, type } = req.query;
    const archived = req.query.archived === 'true';

    // Get user's groups
    const userGroups = await Group.find({ users: req.userId }).select('_id');
    const groupIds = userGroups.map(g => g._id);

    // Guest lists hold RSVPs, not tasks: keep their rows out of the task list.
    const guestListIds = await List.find({
      type: 'guests',
      $or: [{ owner: req.userId }, { members: req.userId }],
    }).distinct('_id');

    const query = buildTaskListQuery({ userId: req.userId, groupIds, state, type, hiddenListIds: guestListIds, archived });

    const tasks = await Task.find(query)
      .populate('owner', 'name email')
      .populate('assignees', 'name email')
      .populate('group', 'name')
      .populate('type', 'name format')
      .populate('list', 'name type color')
      .sort(archived ? { archivedAt: -1 } : { createdAt: -1 })
      .limit(archived ? 200 : 0);

    res.json({ tasks });
  } catch (error) {
    next(error);
  }
};

// Get single task
const getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('owner', 'name email')
      .populate('assignees', 'name email')
      .populate('group', 'name')
      .populate('list', 'name type owner members admins assignment')
      .populate('type', 'name format')
      .populate('parent', 'title')
      .populate('rotation.members', 'name')
      .populate({ path: 'checkOf', select: 'title state deadline assignees', populate: { path: 'assignees', select: 'name' } });

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    // Check read permission
    if (!await canReadTask(task, req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const [withSubList] = await attachSubLists([task], req.userId);
    res.json({ task: withSubList });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createTask,
  getTasks,
  getTask,
};
