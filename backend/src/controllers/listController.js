const List = require('../models/List');
const Task = require('../models/Task');
const User = require('../models/User');
const Group = require('../models/Group');
const { getRandomListColor } = require('../config/listColors');
const { attachSubLists } = require('../utils/subLists');
const { listDatesError } = require('../utils/listDates');
const { visibleTaskFilter } = require('../utils/eventPeople');
const { archiveFinishedEvents, openedFromMap } = require('../utils/listArchive');
const { canEditProgramme } = require('../utils/programmeAccess');
const { noteCountsByTask } = require('../utils/noteCounts');

// Lists: create, read (all / one with its tasks) and update.

// What a list's counts count. A workout list's items are its sessions; their exercises are sub-tasks.
const countedItems = (list) => ({
  list: list._id,
  isTemplate: { $ne: true },
  archivedAt: null,
  ...(list.type === 'workout' && { parent: null }),
});

// Create a new list
const createList = async (req, res, next) => {
  try {
    const { name, description, type, settings, groupId, deadline, endsAt, allDay } = req.body;
    const userId = req.user._id;

    const datesProblem = listDatesError(deadline, endsAt);
    if (datesProblem) return res.status(400).json({ error: datesProblem });

    let groupMembers = [];
    if (groupId) {
      const group = await Group.findById(groupId);
      if (!group) return res.status(404).json({ error: 'Group not found' });
      if (!group.users.some(u => u.toString() === userId.toString())) {
        return res.status(403).json({ error: 'You are not a member of this group' });
      }
      groupMembers = group.users.map(u => u.toString());
    }

    const memberSet = [...new Set([userId.toString(), ...groupMembers])];

    const list = await List.create({
      name,
      description: description || '',
      type: type || 'standard',
      color: getRandomListColor(),
      owner: userId,
      members: memberSet,
      admins: [userId],
      group: groupId || null,
      settings: settings || {},
      deadline: deadline ? new Date(deadline) : null,
      endsAt: endsAt ? new Date(endsAt) : null,
      allDay: allDay === true,
    });

    // Add list to all members' lists
    await User.updateMany(
      { _id: { $in: memberSet } },
      { $addToSet: { lists: list._id } }
    );

    res.status(201).json({ list });
  } catch (error) {
    next(error);
  }
};

// Get all lists for current user. `archived=true` lists the archive instead.
// Events that are over are archived first, so they drop out of the Lists tab.
// Each list carries `openedFrom`: the ids of the user's lists with a row opening it.
const getLists = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { type, groupId, archived } = req.query;

    await archiveFinishedEvents(userId);

    const query = {
      // Archived lists match `archivedAt: null` only when the field is unset or null.
      archivedAt: archived === 'true' ? { $ne: null } : null,
      $or: [
        { owner: userId },
        { members: userId },
      ],
    };

    if (type) query.type = type;
    if (groupId) query.group = groupId;

    const lists = await List.find(query)
      .populate('owner', 'name email')
      .sort(archived === 'true' ? { archivedAt: -1 } : { createdAt: -1 });

    const openedFrom = await openedFromMap(lists.map((l) => l._id), userId);

    // Add task counts for each list
    const listsWithCounts = await Promise.all(
      lists.map(async (list) => {
        const counted = countedItems(list);
        const taskCount = await Task.countDocuments(counted);
        const incompleteCount = await Task.countDocuments({ ...counted, state: { $ne: 'done' } });
        return {
          ...list.toObject(),
          taskCount,
          incompleteCount,
          openedFrom: openedFrom.get(String(list._id)) || [],
        };
      })
    );

    res.json({ lists: listsWithCounts });
  } catch (error) {
    next(error);
  }
};

// Get a single list with its tasks
const getList = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const { includeCompletion } = req.query;
    const TaskCompletion = require('../models/TaskCompletion');

    const list = await List.findById(id)
      .populate('owner', 'name email')
      .populate('members', 'name email')
      .populate('admins', 'name email')
      .populate('attendance.user', 'name email')
      .populate('group', 'name');

    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    if (!list.hasAccess(userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Handle reset behavior: reset all completed tasks to 'todo' if completionBehavior is 'reset'
    if (list.settings.completionBehavior === 'reset') {
      await Task.updateMany(
        { list: id, state: 'done' },
        { state: 'todo' }
      );
    }

    // Get top-level tasks for this list (exclude child tasks that belong to a
    // parent, and archived/soft-deleted sessions)
    const tasks = await Task.find({ list: id, parent: { $exists: false }, archivedAt: null, ...visibleTaskFilter(userId) })
      .populate('owner', 'name')
      .populate('assignees', 'name')
      .populate('type', 'name format')
      .sort({ sortOrder: 1, createdAt: -1 });

    // If requested, include completion info for each task
    let tasksWithCompletion = tasks;
    if (includeCompletion === 'true') {
      tasksWithCompletion = await Promise.all(
        tasks.map(async (task) => {
          const lastCompletion = await TaskCompletion.findOne({
            task: task._id,
            skipped: false,
          }).sort({ completedAt: -1 });

          let daysSinceCompletion = null;
          if (lastCompletion) {
            const now = new Date();
            const completedAt = new Date(lastCompletion.completedAt);
            daysSinceCompletion = Math.floor(
              (now - completedAt) / (1000 * 60 * 60 * 24)
            );
          }

          return {
            ...task.toObject(),
            daysSinceCompletion,
            lastCompletedAt: lastCompletion?.completedAt || null,
          };
        })
      );
    }

    res.json({
      list,
      tasks: await attachSubLists(tasksWithCompletion, userId),
      noteCounts: await noteCountsByTask(id, userId),
    });
  } catch (error) {
    next(error);
  }
};

// Update a list
const updateList = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const { name, settings } = req.body;

    const list = await List.findById(id);

    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    if (!list.isAdmin(userId)) {
      // A member who may edit a workout programme can change its name and description.
      const onlyText = Object.keys(req.body).every((k) => k === 'name' || k === 'description');
      if (!(list.type === 'workout' && onlyText && canEditProgramme(list, userId))) {
        return res.status(403).json({ error: 'Only admins can update the list' });
      }
    }

    // Don't allow changing type or isDefault
    if (name) list.name = name;
    if ('description' in req.body) list.description = req.body.description || '';
    if (settings) list.settings = { ...list.settings, ...settings };
    if ('deadline' in req.body) {
      list.deadline = req.body.deadline ? new Date(req.body.deadline) : null;
    }
    if ('endsAt' in req.body) {
      list.endsAt = req.body.endsAt ? new Date(req.body.endsAt) : null;
    }
    if ('allDay' in req.body) {
      list.allDay = req.body.allDay === true;
    }
    const datesProblem = listDatesError(list.deadline, list.endsAt);
    if (datesProblem) return res.status(400).json({ error: datesProblem });

    if ('groupId' in req.body) {
      const newGroupId = req.body.groupId || null;
      if (newGroupId && newGroupId !== list.group?.toString()) {
        const group = await Group.findById(newGroupId);
        if (!group) return res.status(404).json({ error: 'Group not found' });
        const newMembers = group.users.map(u => u.toString());
        const existingMembers = list.members.map(m => m.toString());
        const toAdd = newMembers.filter(m => !existingMembers.includes(m));
        if (toAdd.length > 0) {
          list.members.push(...toAdd);
          await User.updateMany({ _id: { $in: toAdd } }, { $addToSet: { lists: list._id } });
        }
      }
      list.group = newGroupId;
    }

    await list.save();
    res.json({ list });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  countedItems,
  createList,
  getLists,
  getList,
  updateList,
};
