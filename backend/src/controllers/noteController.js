const Note = require('../models/Note');
const List = require('../models/List');
const Task = require('../models/Task');
const WorkoutSession = require('../models/WorkoutSession');
const { canReadTask } = require('../utils/taskAccess');
const { readableNotesFilter, canEditNote, canDeleteNote } = require('../utils/noteAccess');

// Notes: a title + body on a list, an item, or a workout session.
// See docs/features/notes.md.

const AUTHOR_FIELDS = '_id name';

const getId = (field) => {
  if (!field) return null;
  return field._id ? field._id.toString() : field.toString();
};

class NoteError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Which list a note belongs to, from what it's attached to. Fails when the
// targets don't exist, aren't the caller's to use, or disagree about the list.
// Only the person who did a workout may write notes on it; reading follows the list.
const resolveListId = async ({ list, task, workoutSession }, user, { writing = false } = {}) => {
  const userId = user._id;
  const candidates = [];

  if (workoutSession) {
    const session = await WorkoutSession.findById(workoutSession).select('user phase');
    if (!session || (writing && getId(session.user) !== userId.toString())) throw new NoteError(404, 'Workout session not found');
    if (!session.phase) throw new NoteError(400, 'Workout session has no programme');
    candidates.push(getId(session.phase));
  }
  if (task) {
    const found = await Task.findById(task).select('owner assignees list group');
    if (!found || !(await canReadTask(found, userId))) throw new NoteError(404, 'Item not found');
    if (!found.list) throw new NoteError(400, 'Item is not on a list');
    candidates.push(getId(found.list));
  }
  if (list) candidates.push(list.toString());

  if (new Set(candidates).size > 1) throw new NoteError(400, 'Note targets are on different lists');
  return candidates[0] || getId(user.defaultTodoList);
};

const loadAccessibleList = async (listId, userId) => {
  const list = listId ? await List.findById(listId).select('owner members admins') : null;
  if (!list || !list.hasAccess(userId)) throw new NoteError(404, 'List not found or access denied');
  return list;
};

const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (error) {
    if (error instanceof NoteError) return res.status(error.status).json({ error: error.message });
    return next(error);
  }
};

// GET /api/notes?list=&task=&workoutSession= — the notes the caller can read.
// `list` returns the list's own notes and those on its items.
const getNotes = handle(async (req, res) => {
  const { list, task, workoutSession } = req.query;
  if (!list && !task && !workoutSession) throw new NoteError(400, 'Pass list, task or workoutSession');
  const listId = await resolveListId({ list, task, workoutSession }, req.user);
  await loadAccessibleList(listId, req.user._id);

  const filter = { list: listId, ...readableNotesFilter(req.user._id) };
  if (task) filter.task = task;
  if (workoutSession) filter.workoutSession = workoutSession;

  const notes = await Note.find(filter).populate('author', AUTHOR_FIELDS).sort({ createdAt: -1 });
  res.json({ notes });
});

// POST /api/notes
const createNote = handle(async (req, res) => {
  const userId = req.user._id;
  const { list, task, workoutSession, title, body, visibility, clientRef } = req.body;

  if (clientRef) {
    const existing = await Note.findOne({ author: userId, clientRef }).populate('author', AUTHOR_FIELDS);
    if (existing) return res.json({ note: existing });
  }

  const listId = await resolveListId({ list, task, workoutSession }, req.user, { writing: true });
  await loadAccessibleList(listId, userId);

  const created = await Note.create({
    title,
    body: body || '',
    author: userId,
    list: listId,
    task: task || null,
    workoutSession: workoutSession || null,
    visibility: visibility || 'private',
    ...(clientRef ? { clientRef } : {}),
  });
  const note = await Note.findById(created._id).populate('author', AUTHOR_FIELDS);
  return res.status(201).json({ note });
});

// PATCH /api/notes/:id — author only.
const updateNote = handle(async (req, res) => {
  const note = await Note.findById(req.params.id);
  if (!note) throw new NoteError(404, 'Note not found');
  if (!canEditNote(note, req.user._id)) throw new NoteError(403, 'Only the author can edit a note');

  ['title', 'body', 'visibility'].forEach((field) => {
    if (req.body[field] !== undefined) note[field] = req.body[field];
  });
  await note.save();

  const updated = await Note.findById(note._id).populate('author', AUTHOR_FIELDS);
  res.json({ note: updated });
});

// DELETE /api/notes/:id — author, or the list's owner/admin for a shared note.
const deleteNote = handle(async (req, res) => {
  const note = await Note.findById(req.params.id);
  if (!note) throw new NoteError(404, 'Note not found');
  const list = await List.findById(note.list).select('owner admins');
  if (!canDeleteNote(note, list, req.user._id)) throw new NoteError(403, 'You cannot delete this note');

  await note.deleteOne();
  res.json({ message: 'Note deleted' });
});

module.exports = { getNotes, createNote, updateNote, deleteNote };
