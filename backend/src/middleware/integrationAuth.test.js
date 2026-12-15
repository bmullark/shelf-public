jest.mock('../models/IntegrationToken', () => ({ findOne: jest.fn(), updateOne: jest.fn() }));
jest.mock('../models/List', () => ({ findById: jest.fn() }));
jest.mock('../models/User', () => ({ findById: jest.fn() }));

const IntegrationToken = require('../models/IntegrationToken');
const List = require('../models/List');
const User = require('../models/User');
const { requireIntegrationScope } = require('./integrationAuth');
const { generateToken, hashToken } = require('../utils/integrationTokens');

const { token: RAW } = generateToken();
const tokenDoc = (overrides = {}) => ({ _id: 'tok1', owner: 'u1', list: 'l1', scopes: ['guests:write'], ...overrides });
const listDoc = (overrides = {}) => ({ _id: 'l1', archivedAt: null, isAdmin: (u) => u === 'u1', ...overrides });

const run = async (authorization) => {
  const req = { headers: authorization ? { authorization } : {} };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();
  await requireIntegrationScope('guests:write')(req, res, next);
  return { req, res, next };
};

beforeEach(() => {
  jest.clearAllMocks();
  IntegrationToken.updateOne.mockResolvedValue({});
});

describe('requireIntegrationScope', () => {
  it('rejects a missing or non-integration token', async () => {
    expect((await run()).res.status).toHaveBeenCalledWith(401);
    expect((await run('Bearer eyJhbGciOi.user.jwt')).res.status).toHaveBeenCalledWith(401);
    expect(IntegrationToken.findOne).not.toHaveBeenCalled();
  });

  it('looks the token up by hash and rejects unknown or revoked ones', async () => {
    IntegrationToken.findOne.mockResolvedValue(null);
    const { res } = await run(`Bearer ${RAW}`);
    expect(IntegrationToken.findOne).toHaveBeenCalledWith({ tokenHash: hashToken(RAW), revokedAt: null });
    expect(res.status).toHaveBeenCalledWith(401);
  });

  it('requires the scope', async () => {
    IntegrationToken.findOne.mockResolvedValue(tokenDoc({ scopes: [] }));
    expect((await run(`Bearer ${RAW}`)).res.status).toHaveBeenCalledWith(403);
  });

  it('stops working when the creator is no longer a list admin', async () => {
    IntegrationToken.findOne.mockResolvedValue(tokenDoc());
    List.findById.mockResolvedValue(listDoc({ isAdmin: () => false }));
    expect((await run(`Bearer ${RAW}`)).res.status).toHaveBeenCalledWith(403);
  });

  it('stops working when the list is archived', async () => {
    IntegrationToken.findOne.mockResolvedValue(tokenDoc());
    List.findById.mockResolvedValue(listDoc({ archivedAt: new Date() }));
    expect((await run(`Bearer ${RAW}`)).res.status).toHaveBeenCalledWith(403);
  });

  it('passes the token and its list on, and records use', async () => {
    IntegrationToken.findOne.mockResolvedValue(tokenDoc());
    List.findById.mockResolvedValue(listDoc());
    const { req, next } = await run(`Bearer ${RAW}`);
    expect(next).toHaveBeenCalledWith();
    expect(req.integration).toMatchObject({ token: { _id: 'tok1' }, list: { _id: 'l1' } });
    expect(IntegrationToken.updateOne).toHaveBeenCalledWith({ _id: 'tok1' }, { $set: { lastUsedAt: expect.any(Date) } });
  });

  it('lets a list-less token through only while its owner is an admin', async () => {
    IntegrationToken.findOne.mockResolvedValue(tokenDoc({ list: null, scopes: ['guests:write', 'tickets:triage'] }));
    User.findById.mockReturnValue({ select: () => Promise.resolve({ isAdmin: false }) });
    expect((await run(`Bearer ${RAW}`)).res.status).toHaveBeenCalledWith(403);

    User.findById.mockReturnValue({ select: () => Promise.resolve({ isAdmin: true, disabledAt: null }) });
    const { req, next } = await run(`Bearer ${RAW}`);
    expect(next).toHaveBeenCalledWith();
    expect(req.integration.list).toBeNull();
  });
});
