jest.mock('../models/List', () => ({ findById: jest.fn(), find: jest.fn() }));
jest.mock('../models/Task', () => ({ aggregate: jest.fn(), find: jest.fn() }));
jest.mock('../models/DailyPlan', () => ({ findOne: jest.fn(), normalizeDate: (d) => d }));

const List = require('../models/List');
const Task = require('../models/Task');
const DailyPlan = require('../models/DailyPlan');
const { subListError, attachSubLists, progressByList, groupOpenedLists } = require('./subLists');

const ME = 'u1';
const A = '64b000000000000000000001';
const B = '64b000000000000000000002';
const listDoc = (id, members, extra = {}) => ({
  _id: id,
  name: `List ${id.slice(-1)}`,
  type: 'project',
  color: 2,
  hasAccess: (u) => members.includes(String(u)),
  ...extra,
});

beforeEach(() => {
  jest.clearAllMocks();
  DailyPlan.findOne.mockReturnValue({ select: () => ({ lean: () => Promise.resolve(null) }) });
});

describe('subListError', () => {
  it('allows no sub-list', async () => {
    expect(await subListError(undefined, ME, A)).toBeNull();
  });

  it('rejects opening its own list', async () => {
    expect(await subListError(A, ME, A)).toMatch(/own list/);
  });

  it('requires access to the target list', async () => {
    List.findById.mockReturnValue({ select: () => Promise.resolve(listDoc(B, ['other'])) });
    expect(await subListError(B, ME, A)).toMatch(/access denied/);
    List.findById.mockReturnValue({ select: () => Promise.resolve(listDoc(B, [ME])) });
    expect(await subListError(B, ME, A)).toBeNull();
  });
});

describe('attachSubLists', () => {
  it('replaces the id with the child list and its progress', async () => {
    List.find.mockReturnValue({ select: () => Promise.resolve([listDoc(B, [ME])]) });
    Task.aggregate.mockResolvedValue([{ _id: B, total: 7, done: 3, active: 1 }]);
    const [withSub, without] = await attachSubLists([{ _id: 't1', subList: B }, { _id: 't2' }], ME);
    expect(withSub.subList).toEqual({ _id: B, name: 'List 2', type: 'project', color: 2, done: 3, total: 7, active: 1 });
    expect(without).toEqual({ _id: 't2' });
  });

  it('counts open tasks on the viewer’s plan today as active', async () => {
    const planned = '64b0000000000000000000aa';
    DailyPlan.findOne.mockReturnValue({ select: () => ({ lean: () => Promise.resolve({ items: [{ task: planned }] }) }) });
    List.find.mockReturnValue({ select: () => Promise.resolve([listDoc(B, [ME])]) });
    Task.aggregate.mockResolvedValue([{ _id: B, total: 2, done: 0, active: 1 }]);
    await attachSubLists([{ _id: 't1', subList: B }], ME);
    expect(DailyPlan.findOne).toHaveBeenCalledWith(expect.objectContaining({ user: ME }));
    const group = Task.aggregate.mock.calls[0][0][1].$group;
    expect(JSON.stringify(group.active)).toContain(planned);
  });

  it('hides a child list the viewer cannot see', async () => {
    List.find.mockReturnValue({ select: () => Promise.resolve([listDoc(B, ['other'])]) });
    Task.aggregate.mockResolvedValue([]);
    const [task] = await attachSubLists([{ _id: 't1', subList: B }], ME);
    expect(task.subList).toBeNull();
  });

  it('skips the lookups when nothing opens a list', async () => {
    await attachSubLists([{ _id: 't1' }], ME);
    expect(List.find).not.toHaveBeenCalled();
  });
});

describe('helpers', () => {
  it('maps aggregate rows to progress', () => {
    expect(progressByList([{ _id: A, total: 2, done: 1 }]).get(A)).toEqual({ done: 1, total: 2, active: 0 });
    expect(progressByList([{ _id: A, total: 2, done: 0, active: 1 }]).get(A)).toEqual({ done: 0, total: 2, active: 1 });
  });

  it('groups opened lists by parent, ignoring self-links', () => {
    const map = groupOpenedLists([
      { list: A, subList: B },
      { list: A, subList: { _id: B } },
      { list: A, subList: A },
    ]);
    expect([...map.get(A)]).toEqual([B]);
  });
});
