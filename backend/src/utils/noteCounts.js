const Note = require('../models/Note');
const { readableNotesFilter } = require('./noteAccess');

// How many notes the caller can read on each item of a list, keyed by task id.
// Items without notes are left out. The caller must already be on the list.
const noteCountsByTask = async (listId, userId) => {
  const notes = await Note.find({ list: listId, task: { $ne: null }, ...readableNotesFilter(userId) }).select('task');
  return notes.reduce((counts, { task }) => {
    const key = task.toString();
    counts[key] = (counts[key] || 0) + 1;
    return counts;
  }, {});
};

module.exports = { noteCountsByTask };
