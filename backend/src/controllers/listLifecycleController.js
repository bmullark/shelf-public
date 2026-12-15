const List = require('../models/List');
const Task = require('../models/Task');
const User = require('../models/User');
const Note = require('../models/Note');
const { nestedListIds } = require('../utils/nestedLists');

// Deleting and archiving lists. Lists created inside an event go with it.

// Delete a list
const deleteList = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const list = await List.findById(id);

    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }

    if (list.owner.toString() !== userId.toString()) {
      return res.status(403).json({ error: 'Only the owner can delete the list' });
    }

    if (list.isDefault) {
      return res.status(400).json({ error: 'Cannot delete the default shopping list' });
    }

    const nested = await nestedListIds(list._id);
    const ids = [list._id, ...nested];
    await Task.deleteMany({ list: { $in: ids } });
    await Note.deleteMany({ list: { $in: ids } });
    await User.updateMany(
      { $or: [{ lists: { $in: ids } }, { pinnedLists: { $in: ids } }] },
      { $pull: { lists: { $in: ids }, pinnedLists: { $in: ids } } }
    );
    await List.deleteMany({ _id: { $in: nested } });
    await list.deleteOne();
    res.json({ message: 'List deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Archive (soft-delete) a list. Unlike deleteList this keeps the list and its
// tasks/completion history in the database — it's just hidden from queries — so
// a programme can be restored or rebuilt later. Pass `{ archived: false }` to
// restore.
const archiveList = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const archived = req.body?.archived !== false; // default true

    const list = await List.findById(id);
    if (!list) {
      return res.status(404).json({ error: 'List not found' });
    }
    if (list.owner.toString() !== userId.toString()) {
      return res.status(403).json({ error: 'Only the owner can archive the list' });
    }
    if (list.isDefault) {
      return res.status(400).json({ error: 'Cannot archive the default list' });
    }

    list.archivedAt = archived ? new Date() : null;
    await list.save();
    await List.updateMany({ parentList: list._id }, { archivedAt: list.archivedAt });
    res.json({ list });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  deleteList,
  archiveList,
};
