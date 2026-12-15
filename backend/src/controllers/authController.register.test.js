jest.mock('../models/User', () => ({ findOne: jest.fn() }));
jest.mock('../utils/accountSetup', () => ({ createAccount: jest.fn(), issueSession: jest.fn() }));
jest.mock('../utils/invitationService', () => ({ attachInvitationAtSignup: jest.fn() }));

const User = require('../models/User');
const { createAccount, issueSession } = require('../utils/accountSetup');
const { register } = require('./authController');

const mockRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};
const found = (user) => ({ select: jest.fn().mockResolvedValue(user) });
const body = { name: 'Jordan', email: 'jordan@example.com', password: 'secret123', clientType: 'web' };

beforeEach(() => jest.clearAllMocks());

describe('register', () => {
  it('creates a coach account when the coach form sends role: coach', async () => {
    User.findOne.mockReturnValue(found(null));
    createAccount.mockResolvedValue({ user: { _id: 'u1', toJSON: () => ({ role: 'coach' }) }, accessToken: 'a', refreshToken: 'r' });
    const res = mockRes();

    await register({ body: { ...body, role: 'coach' } }, res, jest.fn());

    expect(createAccount).toHaveBeenCalledWith(expect.objectContaining({ role: 'coach' }), 'web');
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('still rejects an existing email on normal signup', async () => {
    User.findOne.mockReturnValue(found({ comparePassword: jest.fn() }));
    const res = mockRes();
    await register({ body }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('upgrades an existing account to coach only with its password', async () => {
    const existing = { role: 'member', disabledAt: null, comparePassword: jest.fn(), toJSON() { return { role: this.role }; } };
    User.findOne.mockReturnValue(found(existing));
    issueSession.mockResolvedValue({ accessToken: 'a', refreshToken: 'r' });

    existing.comparePassword.mockResolvedValue(false);
    const wrong = mockRes();
    await register({ body: { ...body, role: 'coach' } }, wrong, jest.fn());
    expect(wrong.status).toHaveBeenCalledWith(401);
    expect(existing.role).toBe('member');

    existing.comparePassword.mockResolvedValue(true);
    const ok = mockRes();
    await register({ body: { ...body, role: 'coach' } }, ok, jest.fn());
    expect(existing.role).toBe('coach');
    expect(ok.json.mock.calls[0][0]).toMatchObject({ upgraded: true, user: { role: 'coach' } });
  });

  it('refuses to upgrade a disabled account', async () => {
    User.findOne.mockReturnValue(found({ disabledAt: new Date(), comparePassword: jest.fn().mockResolvedValue(true) }));
    const res = mockRes();
    await register({ body: { ...body, role: 'coach' } }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(403);
  });
});
