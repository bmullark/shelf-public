const { generateToken, hashToken, looksLikeToken, toTokenSummary } = require('./integrationTokens');

describe('integration tokens', () => {
  it('generates a prefixed random token and stores only its hash', () => {
    const a = generateToken();
    const b = generateToken();
    expect(a.token).toMatch(/^ikt_[A-Za-z0-9_-]{43}$/);
    expect(a.token).not.toEqual(b.token);
    expect(a.tokenHash).toEqual(hashToken(a.token));
    expect(a.tokenHash).not.toContain(a.token);
    expect(a.prefix).toEqual(a.token.slice(0, 10));
  });

  it('recognises token-shaped strings only', () => {
    expect(looksLikeToken(generateToken().token)).toBe(true);
    expect(looksLikeToken('eyJhbGciOiJIUzI1NiJ9.jwt.token')).toBe(false);
    expect(looksLikeToken('ikt_short')).toBe(false);
    expect(looksLikeToken(undefined)).toBe(false);
  });

  it('never exposes the hash in the API shape', () => {
    const summary = toTokenSummary({ _id: 't1', name: 'n8n', prefix: 'ikt_abc123', scopes: ['guests:write'], tokenHash: 'secret', lastUsedAt: null, revokedAt: null, createdAt: 'x' });
    expect(summary).not.toHaveProperty('tokenHash');
    expect(summary).toMatchObject({ name: 'n8n', prefix: 'ikt_abc123' });
  });
});
