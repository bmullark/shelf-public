const crypto = require('crypto');
const { TOKEN_PREFIX } = require('../config/integrations');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

/** A new random token, its hash for storage, and a short display prefix. */
const generateToken = () => {
  const token = `${TOKEN_PREFIX}${crypto.randomBytes(32).toString('base64url')}`;
  return { token, tokenHash: hashToken(token), prefix: token.slice(0, TOKEN_PREFIX.length + 6) };
};

const looksLikeToken = (value) => typeof value === 'string' && value.startsWith(TOKEN_PREFIX) && value.length > 20;

/** The API shape of a token. Never includes the hash. */
const toTokenSummary = (doc) => ({
  _id: doc._id,
  name: doc.name,
  prefix: doc.prefix,
  scopes: doc.scopes,
  lastUsedAt: doc.lastUsedAt,
  revokedAt: doc.revokedAt,
  createdAt: doc.createdAt,
});

module.exports = { hashToken, generateToken, looksLikeToken, toTokenSummary };
