jest.mock('../models/List', () => ({ find: jest.fn(), updateMany: jest.fn() }));
jest.mock('../models/Task', () => ({ find: jest.fn() }));

const List = require('../models/List');
const Task = require('../models/Task');
const { archiveFinishedEvents, openedFromMap } = require('./listArchive');

const NOW = new Date('2026-12-10T10:00:00Z');
const found = (rows) => ({ select: () => Promise.resolve(rows) });

beforeEach(() => jest.clearAllMocks());

describe('archiveFinishedEvents', () => {
  it('archives the user’s finished events and the lists inside them', async () => {
    List.find.mockReturnValue(found([{ _id: 'dinner' }]));
    expect(await archiveFinishedEvents('me', NOW)).toBe(1);

    const [filter] = List.find.mock.calls[0];
    expect(filter.$and).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: 'event' }), { archivedAt: null }, { $or: [{ owner: 'me' }, { members: 'me' }] }])
    );
    expect(List.updateMany).toHaveBeenCalledWith({ _id: { $in: ['dinner'] } }, { archivedAt: NOW });
    expect(List.updateMany).toHaveBeenCalledWith({ parentList: { $in: ['dinner'] }, archivedAt: null }, { archivedAt: NOW });
  });

  it('writes nothing when no event is over', async () => {
    List.find.mockReturnValue(found([]));
    expect(await archiveFinishedEvents('me', NOW)).toBe(0);
    expect(List.updateMany).not.toHaveBeenCalled();
  });
});

describe('openedFromMap', () => {
  it('maps each list to the lists whose rows open it', async () => {
    Task.find.mockReturnValue(
      found([
        { list: 'music', subList: 'song' },
        { list: 'todo', subList: 'song' },
        { list: 'music', subList: 'music' },
      ])
    );
    const map = await openedFromMap(['music', 'todo', 'song'], 'me');
    expect(map.get('song')).toEqual(['music', 'todo']);
    expect(map.has('music')).toBe(false);
  });

  it('skips the query with no lists', async () => {
    expect((await openedFromMap([], 'me')).size).toBe(0);
    expect(Task.find).not.toHaveBeenCalled();
  });
});
