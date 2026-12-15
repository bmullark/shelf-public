jest.mock('../models/List', () => ({ findById: jest.fn() }));

const List = require('../models/List');
const { hasRota, turnIndex, currentMember, advanced, applyRotation, rotationError } = require('./rotation');

const listWith = (ids) => List.findById.mockReturnValue({ select: () => Promise.resolve(ids && { hasAccess: (id) => ids.includes(String(id)) }) });

describe('rota maths', () => {
  const rota = { members: ['leo', 'ana', 'tom'], turn: 1 };

  it('knows whose turn it is, wrapping round', () => {
    expect(currentMember(rota)).toBe('ana');
    expect(turnIndex({ members: ['a', 'b'], turn: 5 })).toBe(1);
  });

  it('passes the turn to the next person and back to the start', () => {
    expect(advanced(rota)).toEqual({ members: rota.members, turn: 2 });
    expect(advanced({ members: rota.members, turn: 2 }).turn).toBe(0);
  });

  it('needs two people to be a rota', () => {
    expect(hasRota({ rotation: { members: ['leo'] } })).toBe(false);
    expect(hasRota({ rotation: null })).toBe(false);
    expect(hasRota({ rotation: rota })).toBe(true);
  });

  it('makes the current person the sole, accepted assignee', () => {
    const task = applyRotation({ rotation: { members: ['leo', 'ana'], turn: 3 }, assignees: ['leo', 'tom'] });
    expect(task.assignees).toEqual(['ana']);
    expect(task.rotation.turn).toBe(1);
    expect(task.assigneeStatus.get('ana')).toBe('accepted');
  });
});

describe('rotationError', () => {
  beforeEach(() => jest.clearAllMocks());

  it('allows clearing a rota', async () => {
    expect(await rotationError(null, 'list')).toBeNull();
  });

  it('wants two different people on the list', async () => {
    listWith(['leo', 'ana']);
    expect(await rotationError({ members: ['leo'] }, 'list')).toMatch(/two different/);
    expect(await rotationError({ members: ['leo', 'leo'] }, 'list')).toMatch(/two different/);
    expect(await rotationError({ members: ['leo', 'stranger'] }, 'list')).toMatch(/on the list/);
    expect(await rotationError({ members: ['leo', 'ana'] }, 'list')).toBeNull();
  });

  it('needs a list to check against', async () => {
    expect(await rotationError({ members: ['leo', 'ana'] }, null)).toMatch(/needs a list/);
  });
});
