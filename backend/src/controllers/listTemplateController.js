const { getTemplatesList, getTemplate } = require('../config/listTemplates');
const List = require('../models/List');
const Task = require('../models/Task');
const User = require('../models/User');

// Get all available list templates
const getTemplates = async (req, res) => {
  const templates = getTemplatesList();
  res.json({ templates });
};

// Get a specific template with full configuration
const getTemplateByType = async (req, res) => {
  const { type } = req.params;
  const template = getTemplate(type);

  if (!template) {
    return res.status(404).json({ error: 'Template not found' });
  }

  res.json({ template });
};

// Create a list from a template
const createFromTemplate = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const {
      templateType,
      name,
      sharedWith = [], // Array of user IDs to share with
      rooms = {}, // { bedroom: 2, bathroom: 1, ... }
      selectedTasks = [], // Array of task keys to include
      taskCustomizations = {}, // { task_key: { effort: 20, recurrence: 'weekly' } }
      customRooms = [], // Array of { name: 'Garage' }
    } = req.body;

    const template = getTemplate(templateType);
    if (!template) {
      return res.status(400).json({ error: 'Invalid template type' });
    }

    // Validate shared users exist
    const validSharedUsers = [];
    for (const sharedUserId of sharedWith) {
      const user = await User.findById(sharedUserId);
      if (user) {
        validSharedUsers.push(sharedUserId);
      }
    }

    // Create the list
    const listMembers = [userId, ...validSharedUsers];
    const list = await List.create({
      name: name || template.name,
      type: template.listType,
      owner: userId,
      members: listMembers,
      admins: [userId],
      isDefault: false,
      settings: {
        allowMemberAdd: true,
        autoResetOnComplete: false,
        trackHistory: true,
      },
    });

    // Add list to owner's lists
    await User.findByIdAndUpdate(userId, {
      $push: { lists: list._id },
    });

    // Add list to shared users' lists
    for (const sharedUserId of validSharedUsers) {
      await User.findByIdAndUpdate(sharedUserId, {
        $push: { lists: list._id },
      });
    }

    // Build room count map (merge defaults with user selections)
    const roomCounts = {};
    for (const room of template.rooms) {
      roomCounts[room.key] = rooms[room.key] !== undefined
        ? rooms[room.key]
        : room.defaultCount;
    }

    // Add custom rooms
    for (const customRoom of customRooms) {
      if (customRoom.name && customRoom.count > 0) {
        const key = customRoom.name.toLowerCase().replace(/\s+/g, '_');
        roomCounts[key] = customRoom.count;
      }
    }

    // Create tasks from selected template tasks
    const createdTasks = [];
    for (const taskKey of selectedTasks) {
      const templateTask = template.suggestedTasks.find(t => t.key === taskKey);
      if (!templateTask) continue;

      // Get customizations if any
      const customization = taskCustomizations[taskKey] || {};
      const effort = customization.effort !== undefined ? customization.effort : templateTask.effort;
      const recurrence = customization.recurrence !== undefined ? customization.recurrence : templateTask.recurrence;

      // Determine how many instances to create based on room count
      let instanceCount = 1;
      if (templateTask.room && roomCounts[templateTask.room]) {
        instanceCount = roomCounts[templateTask.room];
      }

      // Create task instances
      for (let i = 0; i < instanceCount; i++) {
        // Generate title with room number if multiple
        let title = templateTask.title;
        if (instanceCount > 1) {
          // Find room name for display
          const roomConfig = template.rooms.find(r => r.key === templateTask.room);
          const roomName = roomConfig ? roomConfig.name : templateTask.room;
          title = `${templateTask.title} (${roomName} ${i + 1})`;
        }

        const task = await Task.create({
          title,
          description: templateTask.description,
          owner: userId,
          assignees: listMembers,
          list: list._id,
          state: 'todo',
          effort,
          recurrence,
          listTemplateType: templateType,
          listTemplateTaskKey: taskKey,
        });

        createdTasks.push(task);
      }
    }

    // Also create tasks for custom rooms if there are any tasks with null room
    const generalTasks = template.suggestedTasks.filter(t => t.room === null);
    for (const taskKey of selectedTasks) {
      const templateTask = generalTasks.find(t => t.key === taskKey);
      if (!templateTask) continue;

      // Skip if already processed (tasks with rooms are processed above)
      if (createdTasks.some(t => t.listTemplateTaskKey === taskKey)) continue;

      const customization = taskCustomizations[taskKey] || {};
      const effort = customization.effort !== undefined ? customization.effort : templateTask.effort;
      const recurrence = customization.recurrence !== undefined ? customization.recurrence : templateTask.recurrence;

      const task = await Task.create({
        title: templateTask.title,
        description: templateTask.description,
        owner: userId,
        assignees: listMembers,
        list: list._id,
        state: 'todo',
        effort,
        recurrence,
        listTemplateType: templateType,
        listTemplateTaskKey: taskKey,
      });

      createdTasks.push(task);
    }

    await list.populate('owner', 'name email');
    await list.populate('members', 'name email');

    res.status(201).json({
      list,
      tasks: createdTasks,
      taskCount: createdTasks.length,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTemplates,
  getTemplateByType,
  createFromTemplate,
};
