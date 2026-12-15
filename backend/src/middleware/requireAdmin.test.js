const { requireAdmin } = require('./requireAdmin');

const res = () => {
  const r = {};
  r.status = jest.fn(() => r);
  r.json = jest.fn(() => r);
  return r;
};

describe('requireAdmin', () => {
  it('lets admins through and blocks everyone else', () => {
    const next = jest.fn();
    requireAdmin({ user: { isAdmin: true } }, res(), next);
    expect(next).toHaveBeenCalled();

    const blocked = res();
    requireAdmin({ user: { isAdmin: false, role: 'coach' } }, blocked, jest.fn());
    expect(blocked.status).toHaveBeenCalledWith(403);
  });
});
