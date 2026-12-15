jest.mock('../models/Task', () => jest.fn());
jest.mock('../models/Group', () => ({}));
jest.mock('../models/Logbook', () => ({ create: jest.fn() }));
jest.mock('../models/List', () => ({}));
jest.mock('../utils/taskAccess', () => ({ canReadTask: jest.fn(), canUpdateTask: jest.fn(), taskPlacementError: jest.fn() }));
jest.mock('../utils/subLists', () => ({ subListError: jest.fn().mockResolvedValue(null), attachSubLists: jest.fn() }));
jest.mock('../utils/programmeAccess', () => ({ programmeEditAllowed: jest.fn().mockResolvedValue(null), touchesStructure: () => false }));
jest.mock('../utils/taskListQuery', () => ({}));
jest.mock('../utils/notificationService', () => ({}));
jest.mock('../utils/taskAssignment', () => ({
  checkAutoAccept: jest.fn(),
  getId: (f) => (f && f._id ? String(f._id) : f ? String(f) : null),
}));

const Task = require('../models/Task');
const { canUpdateTask, taskPlacementError } = require('../utils/taskAccess');
const { createTask } = require('./taskController');
const { updateTask } = require('./taskUpdateController');

const res = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn() });

beforeEach(() => jest.clearAllMocks());

describe('task placement', () => {
  it('refuses to create a task on someone else’s list', async () => {
    taskPlacementError.mockResolvedValue('List not found or access denied');
    const r = res();
    await createTask({ body: { title: 'Sneaky', list: 'theirs', parent: 'p1' }, userId: 'me' }, r, jest.fn());
    expect(taskPlacementError).toHaveBeenCalledWith({ list: 'theirs', parent: 'p1' }, 'me');
    expect(r.status).toHaveBeenCalledWith(403);
    expect(Task).not.toHaveBeenCalled();
  });

  it('checks only a real move on update, so an assignee can re-save a task off their lists', async () => {
    const task = { list: 'l1', parent: null, assignees: [], save: jest.fn() };
    Task.findById = jest.fn().mockResolvedValue(task);
    canUpdateTask.mockResolvedValue(true);
    taskPlacementError.mockResolvedValue(null);
    await updateTask({ params: { id: 't' }, body: { title: 'x', list: 'l1' }, userId: 'me' }, res(), jest.fn());
    expect(taskPlacementError).toHaveBeenLastCalledWith({ list: null, parent: null }, 'me');

    taskPlacementError.mockResolvedValue('List not found or access denied');
    const r = res();
    await updateTask({ params: { id: 't' }, body: { list: 'theirs' }, userId: 'me' }, r, jest.fn());
    expect(taskPlacementError).toHaveBeenLastCalledWith({ list: 'theirs', parent: null }, 'me');
    expect(r.status).toHaveBeenCalledWith(403);
  });
});
