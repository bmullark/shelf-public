const { buildTaskListQuery } = require('./taskListQuery');

describe('buildTaskListQuery', () => {
  it('reads tasks the user owns, is assigned or shares via a group', () => {
    expect(buildTaskListQuery({ userId: 'u1', groupIds: ['g1'] })).toEqual({
      $or: [{ owner: 'u1' }, { assignees: 'u1' }, { group: { $in: ['g1'] } }],
      archivedAt: null,
    });
  });

  it('leaves archived tasks out unless asked for the archive', () => {
    expect(buildTaskListQuery({ userId: 'u1', archived: true }).archivedAt).toEqual({ $ne: null });
  });

  it('applies state and type filters', () => {
    const q = buildTaskListQuery({ userId: 'u1', state: 'todo', type: 't1' });
    expect(q.state).toBe('todo');
    expect(q.type).toBe('t1');
  });

  it('hides rows from guest lists (RSVPs are not tasks)', () => {
    expect(buildTaskListQuery({ userId: 'u1', hiddenListIds: ['guests1'] }).list).toEqual({ $nin: ['guests1'] });
    expect(buildTaskListQuery({ userId: 'u1' }).list).toBeUndefined();
  });
});
