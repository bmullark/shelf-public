jest.mock('../models/Task', () => ({ findById: jest.fn() }));
jest.mock('../models/Logbook', () => ({ create: jest.fn() }));
jest.mock('../models/Note', () => ({ deleteMany: jest.fn() }));
jest.mock('../utils/taskAccess', () => ({ canReadTask: jest.fn(), canUpdateTask: jest.fn(), canArchiveTask: jest.fn() }));
jest.mock('../utils/notificationService', () => ({}));
jest.mock('../utils/programmeAccess', () => ({ programmeEditAllowed: jest.fn() }));
jest.mock('../utils/suggestionEnrichment', () => ({}));

const Task = require('../models/Task');
const Logbook = require('../models/Logbook');
const { canArchiveTask } = require('../utils/taskAccess');
const { programmeEditAllowed } = require('../utils/programmeAccess');
const { archiveTask, deleteTask } = require('./taskLifecycleController');

const mockRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

const makeTask = () => ({ _id: 't1', owner: 'owner', archivedAt: null, save: jest.fn() });

beforeEach(() => {
  jest.clearAllMocks();
  Logbook.create.mockResolvedValue({});
});

describe('archiveTask', () => {
  it('lets a list member who is not the owner archive a task', async () => {
    const task = makeTask();
    Task.findById.mockResolvedValue(task);
    canArchiveTask.mockResolvedValue(true);
    const res = mockRes();

    await archiveTask({ params: { id: 't1' }, body: {}, userId: 'member' }, res, jest.fn());

    expect(canArchiveTask).toHaveBeenCalledWith(task, 'member');
    expect(task.archivedAt).toBeInstanceOf(Date);
    expect(task.save).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ task });
  });

  it('rejects a user without archive access', async () => {
    const task = makeTask();
    Task.findById.mockResolvedValue(task);
    canArchiveTask.mockResolvedValue(false);
    const res = mockRes();

    await archiveTask({ params: { id: 't1' }, body: {}, userId: 'stranger' }, res, jest.fn());

    expect(res.status).toHaveBeenCalledWith(403);
    expect(task.save).not.toHaveBeenCalled();
  });

  it('restores when archived is false', async () => {
    const task = { ...makeTask(), archivedAt: new Date() };
    Task.findById.mockResolvedValue(task);
    canArchiveTask.mockResolvedValue(true);

    await archiveTask({ params: { id: 't1' }, body: { archived: false }, userId: 'owner' }, mockRes(), jest.fn());

    expect(task.archivedAt).toBeNull();
  });
});

describe('deleteTask', () => {
  beforeEach(() => {
    Task.findByIdAndDelete = jest.fn().mockResolvedValue({});
  });

  it('lets a client remove an exercise the coach created on their programme copy', async () => {
    Task.findById.mockResolvedValue({ _id: 't1', owner: 'coach', list: 'l1' });
    programmeEditAllowed.mockResolvedValue(true);
    const res = mockRes();
    await deleteTask({ params: { id: 't1' }, userId: 'client' }, res, jest.fn());
    expect(programmeEditAllowed).toHaveBeenCalledWith('l1', 'client');
    expect(Task.findByIdAndDelete).toHaveBeenCalledWith('t1');
    expect(require('../models/Note').deleteMany).toHaveBeenCalledWith({ task: 't1' });
  });

  it('refuses someone else’s task off a programme, or on a locked one', async () => {
    Task.findById.mockResolvedValue({ _id: 't1', owner: 'coach', list: 'l1' });
    for (const rule of [null, false]) {
      programmeEditAllowed.mockResolvedValue(rule);
      const res = mockRes();
      await deleteTask({ params: { id: 't1' }, userId: 'client' }, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(403);
    }
    expect(Task.findByIdAndDelete).not.toHaveBeenCalled();
  });
});
