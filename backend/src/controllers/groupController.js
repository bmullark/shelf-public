const Group = require('../models/Group');
const User = require('../models/User');
const List = require('../models/List');
const Expense = require('../models/Expense');
const {
  sendGroupAddedNotification,
} = require('../utils/notificationService');

// Create group
const createGroup = async (req, res, next) => {
  try {
    const { name, users, type } = req.body;

    const group = new Group({
      name,
      ...(type ? { type } : {}),
      users: users ? [...new Set([req.userId.toString(), ...users])] : [req.userId],
      admins: [req.userId],
      owner: req.userId,
    });

    await group.save();

    // Add group to creator's groups
    await User.findByIdAndUpdate(req.userId, {
      $addToSet: { groups: group._id },
    });

    // Add group to other users' groups
    if (users && users.length > 0) {
      await User.updateMany(
        { _id: { $in: users } },
        { $addToSet: { groups: group._id } }
      );
    }

    const populatedGroup = await Group.findById(group._id)
      .populate('users', 'name email')
      .populate('admins', 'name email')
      .populate('owner', 'name email');

    // Notify users added to the group (excluding creator)
    if (users && users.length > 0) {
      const creator = await User.findById(req.userId);
      for (const userId of users) {
        if (userId.toString() !== req.userId.toString()) {
          try {
            await sendGroupAddedNotification(userId, populatedGroup, creator);
          } catch (error) {
            console.error('Error sending group added notification:', error);
          }
        }
      }
    }

    res.status(201).json({ group: populatedGroup });
  } catch (error) {
    next(error);
  }
};

// Get user's groups
const getGroups = async (req, res, next) => {
  try {
    const groups = await Group.find({ users: req.userId })
      .populate('users', 'name email')
      .populate('admins', 'name email')
      .populate('owner', 'name email');

    res.json({ groups });
  } catch (error) {
    next(error);
  }
};

// Get single group
const getGroup = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id)
      .populate('users', 'name email')
      .populate('admins', 'name email')
      .populate('owner', 'name email');

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Check if user is member
    if (!group.users.some(u => u._id.toString() === req.userId.toString())) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ group });
  } catch (error) {
    next(error);
  }
};

// Update group (admins only)
const updateGroup = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Check if user is admin
    if (!group.admins.some(a => a.toString() === req.userId.toString())) {
      return res.status(403).json({ error: 'Only admins can update group' });
    }

    const { name, users, admins, autoAcceptAssignments, type, defaultCurrency } = req.body;

    if (defaultCurrency && defaultCurrency !== group.defaultCurrency) {
      if (await Expense.exists({ group: group._id, voidedAt: null })) {
        return res.status(409).json({ error: 'The currency can only change while the kitty is empty' });
      }
      group.defaultCurrency = defaultCurrency;
    }
    if (name) group.name = name;
    if (type !== undefined) group.type = type;
    if (autoAcceptAssignments !== undefined) group.autoAcceptAssignments = autoAcceptAssignments;

    // Handle user changes
    if (users) {
      const oldUsers = group.users.map(u => u.toString());
      const newUsers = [...new Set([group.owner.toString(), ...users])];

      // Remove group from users who were removed
      const removedUsers = oldUsers.filter(u => !newUsers.includes(u));
      if (removedUsers.length > 0) {
        await User.updateMany(
          { _id: { $in: removedUsers } },
          { $pull: { groups: group._id } }
        );
      }

      // Add group to new users
      const addedUsers = newUsers.filter(u => !oldUsers.includes(u));
      if (addedUsers.length > 0) {
        await User.updateMany(
          { _id: { $in: addedUsers } },
          { $addToSet: { groups: group._id } }
        );
      }

      group.users = newUsers;
    }

    // Handle admin changes (owner always remains admin)
    if (admins) {
      group.admins = [...new Set([group.owner.toString(), ...admins])];
    }

    await group.save();

    const updatedGroup = await Group.findById(group._id)
      .populate('users', 'name email')
      .populate('admins', 'name email')
      .populate('owner', 'name email');

    res.json({ group: updatedGroup });
  } catch (error) {
    next(error);
  }
};

// Delete group (owner only)
const deleteGroup = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    // Only owner can delete
    if (group.owner.toString() !== req.userId.toString()) {
      return res.status(403).json({ error: 'Only owner can delete group' });
    }

    // Remove group from all users
    await User.updateMany(
      { groups: group._id },
      { $pull: { groups: group._id } }
    );

    await Group.findByIdAndDelete(req.params.id);

    res.json({ message: 'Group deleted' });
  } catch (error) {
    next(error);
  }
};

// Add user to group (admins only)
const addUserToGroup = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    if (!group.admins.some(a => a.toString() === req.userId.toString())) {
      return res.status(403).json({ error: 'Only admins can add users' });
    }

    const userToAdd = await User.findById(userId);
    if (!userToAdd) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!group.users.some(u => u.toString() === userId)) {
      group.users.push(userId);
      await group.save();

      await User.findByIdAndUpdate(userId, { $addToSet: { groups: group._id } });

      // Add new member to all lists belonging to this group
      const groupLists = await List.find({ group: group._id });
      if (groupLists.length > 0) {
        const listIds = groupLists.map(l => l._id);
        await List.updateMany(
          { _id: { $in: listIds }, members: { $ne: userId } },
          { $addToSet: { members: userId } }
        );
        await User.findByIdAndUpdate(userId, { $addToSet: { lists: { $each: listIds } } });
      }

      try {
        const adder = await User.findById(req.userId);
        await sendGroupAddedNotification(userId, group, adder);
      } catch (error) {
        console.error('Error sending group added notification:', error);
      }
    }

    const updatedGroup = await Group.findById(group._id)
      .populate('users', 'name email')
      .populate('admins', 'name email');

    res.json({ group: updatedGroup });
  } catch (error) {
    next(error);
  }
};

// Remove user from group (admins only, cannot remove owner)
const removeUserFromGroup = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ error: 'Group not found' });
    }

    if (!group.admins.some(a => a.toString() === req.userId.toString())) {
      return res.status(403).json({ error: 'Only admins can remove users' });
    }

    if (group.owner.toString() === userId) {
      return res.status(400).json({ error: 'Cannot remove group owner' });
    }

    group.users = group.users.filter(u => u.toString() !== userId);
    group.admins = group.admins.filter(a => a.toString() !== userId);
    await group.save();

    await User.findByIdAndUpdate(userId, { $pull: { groups: group._id } });

    // Remove user from all lists belonging to this group (unless they own the list)
    const groupLists = await List.find({ group: group._id, owner: { $ne: userId } });
    if (groupLists.length > 0) {
      const listIds = groupLists.map(l => l._id);
      await List.updateMany({ _id: { $in: listIds } }, { $pull: { members: userId, admins: userId } });
      await User.findByIdAndUpdate(userId, { $pull: { lists: { $in: listIds }, pinnedLists: { $in: listIds } } });
    }

    const updatedGroup = await Group.findById(group._id)
      .populate('users', 'name email')
      .populate('admins', 'name email');

    res.json({ group: updatedGroup });
  } catch (error) {
    next(error);
  }
};

// Get all lists belonging to a group
const getGroupLists = async (req, res, next) => {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ error: 'Group not found' });

    if (!group.users.some(u => u.toString() === req.userId.toString())) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const lists = await List.find({ group: group._id })
      .populate('owner', 'name email')
      .sort({ createdAt: -1 });

    res.json({ lists });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createGroup,
  getGroups,
  getGroup,
  updateGroup,
  deleteGroup,
  addUserToGroup,
  removeUserFromGroup,
  getGroupLists,
};
