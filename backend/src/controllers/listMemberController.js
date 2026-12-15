const List = require('../models/List');
const User = require('../models/User');
const { sendListSharedNotification } = require('../utils/notificationService');

// Sharing a list: add or remove a member. (Events use eventPeopleController instead.)

// Add a member to the list
const addMember = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { userId: memberUserId } = req.body;
    const userId = req.user._id;

    const list = await List.findById(id);

    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    if (!list.isAdmin(userId)) {
      return res.status(403).json({ error: 'Only admins can add members' });
    }

    // Check if user exists
    const memberUser = await User.findById(memberUserId);
    if (!memberUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if already a member
    if (list.members.some(m => m.toString() === memberUserId)) {
      return res.status(400).json({ error: 'User is already a member' });
    }

    list.members.push(memberUserId);
    await list.save();

    // Add list to member's lists
    memberUser.lists.push(list._id);
    await memberUser.save();

    try {
      const adder = await User.findById(userId);
      await sendListSharedNotification(memberUserId, list, adder);
    } catch (error) {
      console.error('Error sending list shared notification:', error);
    }

    await list.populate('members', 'name email');
    res.json({ list });
  } catch (error) {
    next(error);
  }
};

// Remove a member from the list
const removeMember = async (req, res, next) => {
  try {
    const { id, memberId } = req.params;
    const userId = req.user._id;

    const list = await List.findById(id);

    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    // Can't remove the owner
    if (list.owner.toString() === memberId) {
      return res.status(400).json({ error: 'Cannot remove the owner' });
    }

    // Only admins or self can remove
    if (!list.isAdmin(userId) && userId.toString() !== memberId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    list.members = list.members.filter(m => m.toString() !== memberId);
    list.admins = list.admins.filter(a => a.toString() !== memberId);
    await list.save();

    // Remove list from member's lists
    await User.findByIdAndUpdate(memberId, {
      $pull: { lists: list._id, pinnedLists: list._id },
    });

    await list.populate('members', 'name email');
    res.json({ list });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addMember,
  removeMember,
};
