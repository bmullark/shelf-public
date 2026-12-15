jest.mock('../models/Task', () => ({ find: jest.fn(), bulkWrite: jest.fn() }));

const Task = require('../models/Task');
const { guestFields, guestChanged, dedupeByExternalId, upsertGuests } = require('./guestSync');

const LIST = 'list1';
const OWNER = 'user1';
const row = (overrides = {}) => ({ externalId: 'g1', name: 'Aoife Murphy', status: 'yes', party: 'The Murphys', dayAfter: true, dietary: 'Vegetarian', respondedAt: '2026-12-01T10:00:00Z', ...overrides });
const mockExisting = (docs) => Task.find.mockReturnValue({ select: () => ({ lean: () => Promise.resolve(docs) }) });

beforeEach(() => jest.clearAllMocks());

describe('guestFields', () => {
  it('checks off a guest who replied', () => {
    expect(guestFields(row())).toMatchObject({ title: 'Aoife Murphy', state: 'done', 'rsvp.status': 'yes', 'rsvp.dayAfter': true, 'rsvp.dietary': 'Vegetarian' });
  });

  it('leaves a guest who has not replied unchecked, with no reply time', () => {
    expect(guestFields(row({ status: 'pending' }))).toMatchObject({ state: 'todo', 'rsvp.respondedAt': null, 'rsvp.dayAfter': false });
  });

  it('drops day-after and dietary for a guest who declined', () => {
    expect(guestFields(row({ status: 'no' }))).toMatchObject({ state: 'done', 'rsvp.dayAfter': false, 'rsvp.dietary': '' });
  });
});

describe('dedupeByExternalId', () => {
  it('keeps the last row for each guest', () => {
    const out = dedupeByExternalId([row({ status: 'pending' }), row({ externalId: ' g1 ', status: 'no' })]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ externalId: 'g1', status: 'no' });
  });
});

describe('guestChanged', () => {
  const stored = { title: 'Aoife Murphy', state: 'done', rsvp: { status: 'yes', party: 'The Murphys', dayAfter: true, dietary: 'Vegetarian', note: '', respondedAt: new Date('2026-12-01T10:00:00Z') } };

  it('is false when nothing differs (dates compared by value)', () => {
    expect(guestChanged(stored, guestFields(row()))).toBe(false);
  });

  it('is true when the reply changes', () => {
    expect(guestChanged(stored, guestFields(row({ dietary: 'Vegan' })))).toBe(true);
  });
});

describe('upsertGuests', () => {
  it('creates new guests, updates changed ones and skips the rest', async () => {
    mockExisting([
      { _id: 't1', ...{ title: 'Aoife Murphy', state: 'done', rsvp: { externalId: 'g1', status: 'yes', party: 'The Murphys', dayAfter: true, dietary: 'Vegetarian', note: '', respondedAt: new Date('2026-12-01T10:00:00Z') } } },
      { _id: 't2', title: 'Ciarán Murphy', state: 'todo', rsvp: { externalId: 'g2', status: 'pending', party: 'The Murphys', dayAfter: false, dietary: '', note: '', respondedAt: null } },
    ]);
    Task.bulkWrite.mockResolvedValue({});

    const result = await upsertGuests({
      listId: LIST,
      ownerId: OWNER,
      rows: [row(), row({ externalId: 'g2', name: 'Ciarán Murphy', status: 'no' }), row({ externalId: 'g3', name: 'Sam Taylor', status: 'pending', party: '' })],
    });

    expect(result).toEqual({ received: 3, created: 1, updated: 1, unchanged: 1 });
    const [ops] = Task.bulkWrite.mock.calls[0];
    expect(ops).toHaveLength(2);
    expect(ops[0].updateOne).toMatchObject({ filter: { _id: 't2' }, update: { $set: { 'rsvp.status': 'no', state: 'done' } } });
    expect(ops[1].updateOne).toMatchObject({
      filter: { list: LIST, 'rsvp.externalId': 'g3' },
      update: { $setOnInsert: { owner: OWNER } },
      upsert: true,
    });
  });

  it('writes nothing when every row is unchanged', async () => {
    mockExisting([{ _id: 't1', title: 'Aoife Murphy', state: 'done', rsvp: { externalId: 'g1', status: 'yes', party: 'The Murphys', dayAfter: true, dietary: 'Vegetarian', note: '', respondedAt: new Date('2026-12-01T10:00:00Z') } }]);
    expect(await upsertGuests({ listId: LIST, ownerId: OWNER, rows: [row()] })).toEqual({ received: 1, created: 0, updated: 0, unchanged: 1 });
    expect(Task.bulkWrite).not.toHaveBeenCalled();
  });
});
