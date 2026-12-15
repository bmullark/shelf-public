jest.mock('../models/List', () => ({ findById: jest.fn() }));

const List = require('../models/List');
const { canEditProgramme, programmeEditAllowed, touchesStructure } = require('./programmeAccess');

const COACH = 'coach';
const CLIENT = 'client';
const STRANGER = 'stranger';

const copy = (assignment = {}) => ({
  type: 'workout',
  owner: { _id: COACH },
  admins: [COACH],
  members: [COACH, CLIENT],
  assignment: { trainerClient: 'tc1', ...assignment },
});

const mockList = (list) => List.findById.mockReturnValue({ select: () => Promise.resolve(list) });

beforeEach(() => jest.clearAllMocks());

describe('canEditProgramme', () => {
  it('lets a client edit their copy of a coach’s programme by default', () => {
    expect(canEditProgramme(copy(), CLIENT)).toBe(true);
    expect(canEditProgramme(copy({ clientCanEdit: true }), CLIENT)).toBe(true);
  });

  it('stops the client, not the coach, once the coach locks the copy', () => {
    expect(canEditProgramme(copy({ clientCanEdit: false }), CLIENT)).toBe(false);
    expect(canEditProgramme(copy({ clientCanEdit: false }), COACH)).toBe(true);
  });

  it('lets members of a shared programme edit, and nobody else', () => {
    const shared = { type: 'workout', owner: 'me', admins: [], members: ['me', 'friend'], assignment: null };
    expect(canEditProgramme(shared, 'friend')).toBe(true);
    expect(canEditProgramme(shared, STRANGER)).toBe(false);
  });
});

describe('programmeEditAllowed', () => {
  it('applies only to workout lists', async () => {
    mockList({ type: 'shopping', owner: 'x', members: [] });
    expect(await programmeEditAllowed('l1', CLIENT)).toBeNull();
    expect(await programmeEditAllowed(null, CLIENT)).toBeNull();
  });

  it('answers for a workout list', async () => {
    mockList(copy({ clientCanEdit: false }));
    expect(await programmeEditAllowed({ _id: 'l1' }, CLIENT)).toBe(false);
    expect(List.findById).toHaveBeenCalledWith('l1');
  });
});

describe('touchesStructure', () => {
  it('treats planning and completing as not editing the programme', () => {
    expect(touchesStructure({ state: 'done' })).toBe(false);
    expect(touchesStructure({ assignees: ['a'] })).toBe(false);
    expect(touchesStructure({ sortOrder: 2 })).toBe(true);
    expect(touchesStructure({ metadata: {} })).toBe(true);
  });
});
