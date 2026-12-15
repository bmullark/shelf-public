jest.mock('../models/List', () => ({ findById: jest.fn(), create: jest.fn() }));
jest.mock('../models/Task', () => ({ find: jest.fn(), create: jest.fn() }));
jest.mock('../models/IntegrationToken', () => ({ find: jest.fn(), create: jest.fn(), findOneAndUpdate: jest.fn() }));
jest.mock('../utils/guestSync', () => ({ upsertGuests: jest.fn() }));

const List = require('../models/List');
const Task = require('../models/Task');
const IntegrationToken = require('../models/IntegrationToken');
const { upsertGuests } = require('../utils/guestSync');
const { createGuestList, createToken, revokeToken, syncGuests } = require('./guestListController');

const ME = 'me';
const PARTNER = 'partner';
const eventList = (overrides = {}) => ({
  _id: 'wedding', name: 'Our wedding', type: 'event', color: 3, owner: ME, members: [PARTNER], admins: [PARTNER], archivedAt: null,
  isAdmin: (u) => [ME, PARTNER].includes(String(u)),
  ...overrides,
});
const call = async (handler, { params = { id: 'wedding' }, body = {}, user = ME, integration } = {}) => {
  const req = { params, body, user: { _id: user }, integration };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();
  await handler(req, res, next);
  return { res, next };
};
const mockLinks = (links) => Task.find.mockReturnValue({ populate: () => Promise.resolve(links) });

beforeEach(() => jest.clearAllMocks());

describe('createGuestList', () => {
  it('only admins can add one', async () => {
    List.findById.mockResolvedValue(eventList());
    const { res } = await call(createGuestList, { user: 'stranger' });
    expect(res.status).toHaveBeenCalledWith(403);
  });

  it('only events have guest lists', async () => {
    List.findById.mockResolvedValue(eventList({ type: 'project' }));
    expect((await call(createGuestList)).res.status).toHaveBeenCalledWith(400);
  });

  it('refuses a second guest list', async () => {
    List.findById.mockResolvedValue(eventList());
    mockLinks([{ subList: { _id: 'g1', type: 'guests', archivedAt: null } }]);
    const { res } = await call(createGuestList);
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ listId: 'g1' }));
  });

  it('creates a guest list shared with the event’s people, opened from the event', async () => {
    List.findById.mockResolvedValue(eventList());
    mockLinks([{ subList: { _id: 'website', type: 'project', archivedAt: null } }]);
    List.create.mockResolvedValue({ _id: 'guests1' });
    Task.create.mockResolvedValue({ _id: 'link1' });

    const { res } = await call(createGuestList, { user: PARTNER });

    expect(List.create).toHaveBeenCalledWith(expect.objectContaining({
      name: 'Our wedding guests', type: 'guests', color: 3, owner: PARTNER, members: [ME], admins: [ME], parentList: 'wedding',
    }));
    expect(Task.create).toHaveBeenCalledWith({ title: 'Guest list', list: 'wedding', owner: PARTNER, subList: 'guests1' });
    expect(res.status).toHaveBeenCalledWith(201);
  });
});

describe('integration tokens', () => {
  it('are only issued on guest lists', async () => {
    List.findById.mockResolvedValue(eventList());
    expect((await call(createToken, { body: { name: 'n8n' } })).res.status).toHaveBeenCalledWith(400);
  });

  it('return the secret once and store only its hash', async () => {
    List.findById.mockResolvedValue(eventList({ type: 'guests' }));
    IntegrationToken.create.mockImplementation(async (doc) => ({ _id: 't1', createdAt: 'now', lastUsedAt: null, revokedAt: null, ...doc }));

    const { res } = await call(createToken, { body: { name: 'n8n RSVP sync' } });

    const stored = IntegrationToken.create.mock.calls[0][0];
    const [body] = res.json.mock.calls[0];
    expect(res.status).toHaveBeenCalledWith(201);
    expect(stored).toMatchObject({ name: 'n8n RSVP sync', owner: ME, list: 'wedding', scopes: ['guests:write'] });
    expect(stored).not.toHaveProperty('token');
    expect(body.token).toMatch(/^ikt_/);
    expect(body.integrationToken).not.toHaveProperty('tokenHash');
  });

  it('revoke only tokens on the same list', async () => {
    List.findById.mockResolvedValue(eventList({ type: 'guests' }));
    IntegrationToken.findOneAndUpdate.mockResolvedValue(null);
    const { res } = await call(revokeToken, { params: { id: 'wedding', tokenId: 'other' } });
    expect(IntegrationToken.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: 'other', list: 'wedding', revokedAt: null }, expect.anything(), expect.anything()
    );
    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe('syncGuests', () => {
  it('upserts onto the token’s list as the token’s owner', async () => {
    upsertGuests.mockResolvedValue({ received: 1, created: 1, updated: 0, unchanged: 0 });
    const rows = [{ externalId: 'g1', name: 'Aoife', status: 'yes' }];
    const { res } = await call(syncGuests, {
      body: { guests: rows },
      integration: { token: { owner: ME }, list: { _id: 'guests1', type: 'guests' } },
    });
    expect(upsertGuests).toHaveBeenCalledWith({ listId: 'guests1', ownerId: ME, rows });
    expect(res.json).toHaveBeenCalledWith({ received: 1, created: 1, updated: 0, unchanged: 0 });
  });
});
