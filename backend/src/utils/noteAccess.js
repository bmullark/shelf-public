const getId = (field) => {
  if (!field) return null;
  return field._id ? field._id.toString() : field.toString();
};

// Mongo filter for the notes `userId` may read among those already on a list
// they're on: shared ones, and their own.
const readableNotesFilter = (userId) => ({
  $or: [{ visibility: 'shared' }, { author: userId }],
});

const canReadNote = (note, list, userId) =>
  !!list && list.hasAccess(userId) && (note.visibility === 'shared' || getId(note.author) === userId.toString());

const canEditNote = (note, userId) => getId(note.author) === userId.toString();

// Authors may delete their notes; a list's owner and admins may also remove
// shared notes from it (they can't edit them).
const canDeleteNote = (note, list, userId) =>
  canEditNote(note, userId) || (note.visibility === 'shared' && !!list && list.isAdmin(userId));

module.exports = { readableNotesFilter, canReadNote, canEditNote, canDeleteNote };
