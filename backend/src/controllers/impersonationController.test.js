jest.mock('../models/User', () => ({ find: jest.fn(), findOne: jest.fn(), findById: jest.fn() }));
jest.mock('../models/AuditLog', () => ({ create: jest.fn().mockResolvedValue({}) }));

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh';

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { impersonate, listPersonas } = require('./impersonationController');
const { requireAdminOrImpersonating } = require('../middleware/requireAdmin');

const res = () => {
  const r = {};
  r.status = jest.fn(() => r);
  r.json = jest.fn(() => r);
  return r;
};
const chain = (value) => ({ select: jest.fn(() => chain(value)), sort: jest.fn(() => Promise.resolve(value)), then: (f) => Promise.resolve(value).then(f) });

beforeEach(() => jest.clearAllMocks());

describe('impersonate', () => {
  const persona = () => ({ _id: 'claire', refreshTokens: [], save: jest.fn().mockResolvedValue(), toJSON: () => ({ _id: 'claire', name: 'Claire' }) });

  it('only looks up persona accounts', async () => {
    User.findOne.mockReturnValue(chain(null));
    const r = res();
    await impersonate({ params: { userId: 'real-user' }, user: { _id: 'admin' } }, r, jest.fn());
    expect(User.findOne).toHaveBeenCalledWith({ _id: 'real-user', isPersona: true, disabledAt: null });
    expect(r.status).toHaveBeenCalledWith(404);
    expect(AuditLog.create).not.toHaveBeenCalled();
  });

  it('issues tokens that name the admin, records the session and audits it', async () => {
    const target = persona();
    User.findOne.mockReturnValue(chain(target));
    const r = res();
    await impersonate({ params: { userId: 'claire' }, user: { _id: 'admin' }, ip: '::1' }, r, jest.fn());
    const body = r.json.mock.calls[0][0];
    expect(body.user.name).toBe('Claire');
    expect(jwt.decode(body.accessToken)).toMatchObject({ userId: 'claire', impersonatedBy: 'admin' });
    expect(jwt.decode(body.refreshToken)).toMatchObject({ impersonatedBy: 'admin' });
    expect(target.refreshTokens).toEqual([body.refreshToken]);
    expect(AuditLog.create).toHaveBeenCalledWith({ actor: 'admin', action: 'user.impersonate', target: 'claire', ip: '::1' });
  });

  it('credits the original admin when switching from one persona to another', async () => {
    User.findOne.mockReturnValue(chain(persona()));
    const r = res();
    await impersonate({ params: { userId: 'claire' }, user: { _id: 'dana' }, impersonatedBy: 'admin' }, r, jest.fn());
    expect(jwt.decode(r.json.mock.calls[0][0].accessToken).impersonatedBy).toBe('admin');
    expect(AuditLog.create.mock.calls[0][0].actor).toBe('admin');
  });
});

describe('listPersonas', () => {
  it('returns active personas only', async () => {
    User.find.mockReturnValue(chain([{ name: 'Claire' }]));
    const r = res();
    await listPersonas({}, r, jest.fn());
    expect(User.find).toHaveBeenCalledWith({ isPersona: true, disabledAt: null });
    expect(r.json).toHaveBeenCalledWith({ personas: [{ name: 'Claire' }] });
  });
});

describe('requireAdminOrImpersonating', () => {
  const run = async (req) => {
    const r = res();
    const next = jest.fn();
    await requireAdminOrImpersonating(req, r, next);
    return { r, next };
  };

  it('lets admins through without a lookup', async () => {
    const { next } = await run({ user: { isAdmin: true } });
    expect(next).toHaveBeenCalled();
    expect(User.findById).not.toHaveBeenCalled();
  });

  it('lets a persona session through while its admin is still an admin', async () => {
    User.findById.mockReturnValue(chain({ isAdmin: true, disabledAt: null }));
    expect((await run({ user: { isAdmin: false }, impersonatedBy: 'admin' })).next).toHaveBeenCalled();
  });

  it('blocks ordinary users and sessions whose admin lost the role', async () => {
    expect((await run({ user: { isAdmin: false } })).r.status).toHaveBeenCalledWith(403);
    User.findById.mockReturnValue(chain({ isAdmin: false }));
    expect((await run({ user: {}, impersonatedBy: 'ex-admin' })).r.status).toHaveBeenCalledWith(403);
  });
});
