const { missingEnv, assertRequiredEnv } = require('./env');

const base = { JWT_SECRET: 'a', JWT_REFRESH_SECRET: 'b' };

describe('env validation', () => {
  it('requires both JWT secrets in every environment', () => {
    expect(missingEnv({})).toEqual(['JWT_SECRET', 'JWT_REFRESH_SECRET']);
    expect(missingEnv({ ...base, JWT_SECRET: '  ' })).toEqual(['JWT_SECRET']);
    expect(missingEnv(base)).toEqual([]);
  });

  it('also requires the database and CORS origin in production', () => {
    expect(missingEnv({ ...base, NODE_ENV: 'production' })).toEqual(['MONGODB_URI', 'CORS_ORIGIN']);
    expect(missingEnv({ ...base, NODE_ENV: 'production', MONGODB_URI: 'm', CORS_ORIGIN: 'c' })).toEqual([]);
  });

  it('throws naming every missing variable', () => {
    expect(() => assertRequiredEnv({})).toThrow('JWT_SECRET, JWT_REFRESH_SECRET');
    expect(() => assertRequiredEnv(base)).not.toThrow();
  });
});
