jest.mock('../models/Note', () => ({ find: jest.fn(), findOne: jest.fn(), findById: jest.fn(), create: jest.fn() }));
jest.mock('../models/List', () => ({ findById: jest.fn() }));
jest.mock('../models/Task', () => ({ findById: jest.fn() }));
jest.mock('../models/WorkoutSession', () => ({ findById: jest.fn() }));
jest.mock('../utils/taskAccess', () => ({ canReadTask: jest.fn() }));

const Note = require('../models/Note');
const List = require('../models/List');
const Task = require('../models/Task');
const WorkoutSession = require('../models/WorkoutSession');
const { canReadTask } = require('../utils/taskAccess');
const { getNotes, createNote, updateNote, deleteNote } = require('./noteController');

const ME = 'me';
const user = { _id: ME, defaultTodoList: 'inbox' };

const selectable = (value) => ({ select: jest.fn().mockResolvedValue(value) });
const populated = (value) => ({ populate: jest.fn().mockResolvedValue(value) });

const makeList = (members = [ME], admins = []) => ({
  owner: 'owner',
  members,
  admins,
  hasAccess(id) { return id === this.owner || this.members.includes(id); },
  isAdmin(id) { return id === this.owner || this.admins.includes(id); },
});

const call = async (handler, req) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();
  await handler({ params: {}, query: {}, body: {}, user, ...req }, res, next);
  if (next.mock.calls.length) throw next.mock.calls[0][0];
  return res;
};

beforeEach(() => {
  jest.clearAllMocks();
  List.findById.mockReturnValue(selectable(makeList()));
  Note.findOne.mockReturnValue(populated(null));
  Note.create.mockImplementation(async (doc) => ({ _id: 'n1', ...doc }));
  Note.findById.mockImplementation(() => populated({ _id: 'n1' }));
});

describe('createNote', () => {
  it('puts a note with no target on the default list, private by default', async () => {
    const res = await call(createNote, { body: { title: 'Ask Sam about Friday' } });
    expect(Note.create).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Ask Sam about Friday', body: '', author: ME, list: 'inbox', task: null, workoutSession: null, visibility: 'private',
    }));
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('takes the list from the item it is attached to', async () => {
    Task.findById.mockReturnValue(selectable({ list: 'project' }));
    canReadTask.mockResolvedValue(true);
    await call(createNote, { body: { title: 'Measured 2.4m', task: 't1', visibility: 'shared' } });
    expect(Note.create).toHaveBeenCalledWith(expect.objectContaining({ list: 'project', task: 't1', visibility: 'shared' }));
  });

  it('refuses an item the caller cannot read', async () => {
    Task.findById.mockReturnValue(selectable({ list: 'project' }));
    canReadTask.mockResolvedValue(false);
    const res = await call(createNote, { body: { title: 'x', task: 't1' } });
    expect(res.status).toHaveBeenCalledWith(404);
    expect(Note.create).not.toHaveBeenCalled();
  });

  it('refuses a list the caller is not on', async () => {
    List.findById.mockReturnValue(selectable(makeList(['someone'])));
    const res = await call(createNote, { body: { title: 'x', list: 'theirs' } });
    expect(res.status).toHaveBeenCalledWith(404);
    expect(Note.create).not.toHaveBeenCalled();
  });

  it('takes the programme from your own workout session, and refuses someone else’s', async () => {
    WorkoutSession.findById.mockReturnValue(selectable({ user: ME, phase: 'programme' }));
    await call(createNote, { body: { title: 'Low energy', workoutSession: 's1' } });
    expect(Note.create).toHaveBeenCalledWith(expect.objectContaining({ list: 'programme', workoutSession: 's1' }));

    WorkoutSession.findById.mockReturnValue(selectable({ user: 'client', phase: 'programme' }));
    const res = await call(createNote, { body: { title: 'x', workoutSession: 's1' } });
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('refuses targets on different lists', async () => {
    Task.findById.mockReturnValue(selectable({ list: 'a' }));
    canReadTask.mockResolvedValue(true);
    const res = await call(createNote, { body: { title: 'x', task: 't1', list: 'b' } });
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('returns the existing note when the same clientRef is sent again', async () => {
    const existing = { _id: 'n0', title: 'Low energy' };
    Note.findOne.mockReturnValue(populated(existing));
    const res = await call(createNote, { body: { title: 'Low energy', clientRef: 'abc' } });
    expect(Note.findOne).toHaveBeenCalledWith({ author: ME, clientRef: 'abc' });
    expect(res.json).toHaveBeenCalledWith({ note: existing });
    expect(Note.create).not.toHaveBeenCalled();
  });
});

describe('getNotes', () => {
  const sorted = (notes) => ({ populate: () => ({ sort: jest.fn().mockResolvedValue(notes) }) });

  it('returns the shared notes on a list plus your own', async () => {
    Note.find.mockReturnValue(sorted([{ _id: 'n1' }]));
    const res = await call(getNotes, { query: { list: 'l1' } });
    expect(Note.find).toHaveBeenCalledWith({ list: 'l1', $or: [{ visibility: 'shared' }, { author: ME }] });
    expect(res.json).toHaveBeenCalledWith({ notes: [{ _id: 'n1' }] });
  });

  it('lets a list member read a session’s notes, filtered to that session', async () => {
    WorkoutSession.findById.mockReturnValue(selectable({ user: 'client', phase: 'programme' }));
    Note.find.mockReturnValue(sorted([]));
    await call(getNotes, { query: { workoutSession: 's1' } });
    expect(Note.find).toHaveBeenCalledWith(expect.objectContaining({ list: 'programme', workoutSession: 's1' }));
  });

  it('needs a filter, and refuses lists the caller is not on', async () => {
    expect((await call(getNotes, { query: {} })).status).toHaveBeenCalledWith(400);
    List.findById.mockReturnValue(selectable(makeList(['someone'])));
    expect((await call(getNotes, { query: { list: 'l1' } })).status).toHaveBeenCalledWith(404);
    expect(Note.find).not.toHaveBeenCalled();
  });
});

describe('updateNote', () => {
  it('lets the author change title, body and visibility', async () => {
    const note = { _id: 'n1', author: ME, title: 'Old', body: '', visibility: 'private', save: jest.fn() };
    Note.findById.mockReturnValueOnce(note);
    await call(updateNote, { params: { id: 'n1' }, body: { title: 'New', visibility: 'shared' } });
    expect(note).toMatchObject({ title: 'New', body: '', visibility: 'shared' });
    expect(note.save).toHaveBeenCalled();
  });

  it('refuses anyone else', async () => {
    const note = { author: 'author', save: jest.fn() };
    Note.findById.mockReturnValueOnce(note);
    const res = await call(updateNote, { params: { id: 'n1' }, body: { title: 'Mine now' } });
    expect(res.status).toHaveBeenCalledWith(403);
    expect(note.save).not.toHaveBeenCalled();
  });
});

describe('deleteNote', () => {
  const note = (visibility) => ({ author: 'author', list: 'l1', visibility, deleteOne: jest.fn() });

  it('lets a list admin remove a shared note but not a private one', async () => {
    List.findById.mockReturnValue(selectable(makeList([ME], [ME])));
    const shared = note('shared');
    Note.findById.mockReturnValueOnce(shared);
    await call(deleteNote, { params: { id: 'n1' } });
    expect(shared.deleteOne).toHaveBeenCalled();

    const hidden = note('private');
    Note.findById.mockReturnValueOnce(hidden);
    const res = await call(deleteNote, { params: { id: 'n2' } });
    expect(res.status).toHaveBeenCalledWith(403);
    expect(hidden.deleteOne).not.toHaveBeenCalled();
  });
});
