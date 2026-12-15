process.env.JWT_SECRET = 'test-access-secret';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';

const jwt = require('jsonwebtoken');
const { generateTokens, verifyRefreshToken } = require('./auth');

const lifetime = (token) => {
  const { iat, exp } = jwt.decode(token);
  return exp - iat;
};

describe('generateTokens', () => {
  it('embeds clientType so a refresh can preserve it', () => {
    const { refreshToken } = generateTokens('u1', 'mobile');
    expect(verifyRefreshToken(refreshToken)).toMatchObject({ userId: 'u1', clientType: 'mobile' });
  });

  it('gives mobile longer-lived tokens than web', () => {
    const mobile = generateTokens('u1', 'mobile');
    const web = generateTokens('u1', 'web');
    expect(lifetime(mobile.accessToken)).toBeGreaterThan(lifetime(web.accessToken));
    expect(lifetime(mobile.refreshToken)).toBeGreaterThan(lifetime(web.refreshToken));
  });

  it('keeps mobile lifetimes when re-issued from a decoded refresh token', () => {
    const first = generateTokens('u1', 'mobile');
    const decoded = verifyRefreshToken(first.refreshToken);
    const rotated = generateTokens(decoded.userId, decoded.clientType);
    expect(lifetime(rotated.accessToken)).toBe(lifetime(first.accessToken));
    expect(lifetime(rotated.refreshToken)).toBe(lifetime(first.refreshToken));
  });

  it('defaults legacy tokens without clientType to web', () => {
    const rotated = generateTokens('u1', undefined);
    expect(lifetime(rotated.accessToken)).toBe(lifetime(generateTokens('u1', 'web').accessToken));
  });
});

describe('authenticate', () => {
  const User = require('../models/User');
  const { authenticate } = require('./auth');
  const res = () => {
    const r = {};
    r.status = jest.fn(() => r);
    r.json = jest.fn(() => r);
    return r;
  };
  const req = () => ({ headers: { authorization: `Bearer ${generateTokens('u1', 'mobile').accessToken}` } });

  afterEach(() => jest.restoreAllMocks());

  it('rejects a disabled account even with a valid token', async () => {
    jest.spyOn(User, 'findById').mockResolvedValue({ _id: 'u1', disabledAt: new Date() });
    const r = res();
    const next = jest.fn();
    await authenticate(req(), r, next);
    expect(r.status).toHaveBeenCalledWith(401);
    expect(r.json).toHaveBeenCalledWith({ error: 'Account disabled' });
    expect(next).not.toHaveBeenCalled();
  });

  it('lets an active account through', async () => {
    jest.spyOn(User, 'findById').mockResolvedValue({ _id: 'u1', disabledAt: null });
    const next = jest.fn();
    await authenticate(req(), res(), next);
    expect(next).toHaveBeenCalled();
  });
});
