jest.mock('../models/List', () => ({ findById: jest.fn() }));
jest.mock('../models/Group', () => ({ findById: jest.fn() }));
jest.mock('../models/Task', () => ({ findById: jest.fn() }));

const List = require('../models/List');
const Group = require('../models/Group');
const Task = require('../models/Task');
const { canReadTask, canUpdateTask, canArchiveTask, taskPlacementError } = require('./taskAccess');

const USER = 'u1';
const OTHER = 'u2';

const mockList = (list) => {
  List.findById.mockReturnValue({ select: () => Promise.resolve(list) });
};

const listWith = (ids) => ({ hasAccess: (id) => ids.includes(id.toString()) });

beforeEach(() => {
  jest.clearAllMocks();
  mockList(null);
  Group.findById.mockResolvedValue(null);
});

describe('taskAccess', () => {
  it('allows the owner (populated or raw id)', async () => {
    expect(await canReadTask({ owner: USER, assignees: [] }, USER)).toBe(true);
    expect(await canReadTask({ owner: { _id: USER }, assignees: [] }, USER)).toBe(true);
  });

  it('allows an assignee', async () => {
    expect(await canReadTask({ owner: OTHER, assignees: [{ _id: USER }] }, USER)).toBe(true);
  });

  it('allows a member of the task list', async () => {
    mockList(listWith([OTHER, USER]));
    expect(await canReadTask({ owner: OTHER, assignees: [], list: 'l1' }, USER)).toBe(true);
    expect(List.findById).toHaveBeenCalledWith('l1');
  });

  it('allows a member of the legacy group', async () => {
    Group.findById.mockResolvedValue({ users: [USER] });
    expect(await canUpdateTask({ owner: OTHER, assignees: [], group: 'g1' }, USER)).toBe(true);
  });

  it('denies an unrelated user', async () => {
    mockList(listWith([OTHER]));
    Group.findById.mockResolvedValue({ users: [OTHER] });
    const task = { owner: OTHER, assignees: [], list: 'l1', group: 'g1' };
    expect(await canReadTask(task, USER)).toBe(false);
    expect(await canUpdateTask(task, USER)).toBe(false);
  });

  it('denies when the list or group no longer exists', async () => {
    expect(await canReadTask({ owner: OTHER, list: 'gone', group: 'gone' }, USER)).toBe(false);
  });
});

describe('canArchiveTask', () => {
  const TRAINER = 'trainer';
  const assignedCopy = (clientCanEdit) => ({
    type: 'workout',
    owner: TRAINER,
    admins: [TRAINER],
    members: [TRAINER, USER],
    assignment: { trainerClient: 'tc1', clientCanEdit },
  });

  it('lets the client archive from their copy unless the trainer locked it', async () => {
    const session = { owner: TRAINER, assignees: [USER], list: 'l1' };
    mockList(assignedCopy(undefined));
    expect(await canArchiveTask(session, USER)).toBe(true);
    mockList(assignedCopy(false));
    expect(await canArchiveTask(session, USER)).toBe(false);
    expect(await canArchiveTask(session, TRAINER)).toBe(true);
  });

  it('falls back to the update rule on ordinary shared lists', async () => {
    mockList({ type: 'standard', owner: OTHER, assignment: null, hasAccess: (id) => [OTHER, USER].includes(id.toString()) });
    expect(await canArchiveTask({ owner: OTHER, assignees: [], list: 'l1' }, USER)).toBe(true);
  });

  it('uses the update rule for tasks without a list', async () => {
    expect(await canArchiveTask({ owner: USER, assignees: [] }, USER)).toBe(true);
    expect(await canArchiveTask({ owner: OTHER, assignees: [] }, USER)).toBe(false);
  });
});

describe('taskPlacementError', () => {
  const mockParent = (task) => Task.findById.mockReturnValue({ select: () => Promise.resolve(task) });

  it('allows no list and no parent', async () => {
    expect(await taskPlacementError({}, USER)).toBeNull();
  });

  it('refuses a list the user is not on, or one that does not exist', async () => {
    mockList(listWith([OTHER]));
    expect(await taskPlacementError({ list: 'l1' }, USER)).toMatch(/access denied/);
    mockList(null);
    expect(await taskPlacementError({ list: 'gone' }, USER)).toMatch(/access denied/);
    mockList(listWith([USER]));
    expect(await taskPlacementError({ list: 'l1' }, USER)).toBeNull();
  });

  it('refuses a parent task the user cannot see', async () => {
    mockParent({ owner: OTHER, assignees: [] });
    expect(await taskPlacementError({ parent: 't1' }, USER)).toMatch(/Parent task/);
    mockParent({ owner: OTHER, assignees: [USER] });
    expect(await taskPlacementError({ parent: 't1' }, USER)).toBeNull();
  });
});
