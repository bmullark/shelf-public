jest.mock('../models/Task', () => ({ findById: jest.fn() }));
jest.mock('../models/TaskCompletion', () => ({ create: jest.fn() }));
jest.mock('../utils/circleCelebrations', () => ({ celebrateAfterDone: jest.fn() }));

const Task = require('../models/Task');
const TaskCompletion = require('../models/TaskCompletion');
const { completeTask } = require('./completionController');

const res = () => {
  const r = {};
  r.status = jest.fn(() => r);
  r.json = jest.fn(() => r);
  return r;
};
const chore = (turn) => ({
  _id: 'bins',
  owner: 'leo',
  assignees: [['leo', 'ana', 'tom'][turn]],
  rotation: { members: ['leo', 'ana', 'tom'], turn },
  list: null,
  save: jest.fn().mockResolvedValue(),
});
const complete = async (task, userId) => {
  Task.findById.mockResolvedValue(task);
  const r = res();
  await completeTask({ params: { taskId: 'bins' }, user: { _id: userId }, body: {} }, r, (e) => { throw e; });
  return r;
};

beforeEach(() => {
  jest.clearAllMocks();
  TaskCompletion.create.mockResolvedValue({ populate: jest.fn().mockResolvedValue() });
});

describe('completing a rota chore', () => {
  it('passes the turn to the next person', async () => {
    const task = chore(1);
    const r = await complete(task, 'ana');
    expect(r.status).toHaveBeenCalledWith(201);
    expect(task.rotation.turn).toBe(2);
    expect(task.assignees).toEqual(['tom']);
    expect(task.save).toHaveBeenCalled();
  });

  it('lets anyone on the rota do it out of turn, and still moves the turn on', async () => {
    const task = chore(1);
    await complete(task, 'tom');
    expect(task.assignees).toEqual(['tom']);
    expect(TaskCompletion.create).toHaveBeenCalledWith(expect.objectContaining({ user: 'tom' }));
  });

  it('turns away people who are not on it', async () => {
    const r = await complete(chore(0), 'stranger');
    expect(r.status).toHaveBeenCalledWith(403);
  });
});
