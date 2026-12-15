const ALWAYS_REQUIRED = ['JWT_SECRET', 'JWT_REFRESH_SECRET'];
const PRODUCTION_REQUIRED = ['MONGODB_URI', 'CORS_ORIGIN'];

const missingEnv = (env = process.env) => {
  const required = env.NODE_ENV === 'production'
    ? [...ALWAYS_REQUIRED, ...PRODUCTION_REQUIRED]
    : ALWAYS_REQUIRED;
  return required.filter((key) => !env[key] || !env[key].trim());
};

const assertRequiredEnv = (env = process.env) => {
  const missing = missingEnv(env);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
};

module.exports = { missingEnv, assertRequiredEnv };
