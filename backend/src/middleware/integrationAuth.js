const IntegrationToken = require('../models/IntegrationToken');
const List = require('../models/List');
const User = require('../models/User');
const { hashToken, looksLikeToken } = require('../utils/integrationTokens');

/**
 * Whether the token's creator still has the rights the token relies on.
 * List-scoped tokens need the creator to administer a live list; other tokens
 * (tickets:triage) need the creator to be an enabled app admin.
 * Returns { list } on success, or an error message.
 */
const tokenAccess = async (token) => {
  if (token.list) {
    const list = await List.findById(token.list);
    if (!list || list.archivedAt || !list.isAdmin(token.owner)) return { error: 'Token no longer has access to its list' };
    return { list };
  }
  const owner = await User.findById(token.owner).select('isAdmin disabledAt');
  if (!owner || owner.disabledAt || !owner.isAdmin) return { error: 'Token owner is no longer an admin' };
  return { list: null };
};

/**
 * Authenticates an integration token (`Authorization: Bearer ikt_…`) and
 * requires `scope`. On success sets `req.integration = { token, list }`;
 * `list` is the one list a list-scoped token may write to (null otherwise).
 *
 * The token is refused once revoked, or when its creator loses the rights it
 * relies on (see tokenAccess).
 */
const requireIntegrationScope = (scope) => async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const raw = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!looksLikeToken(raw)) {
      return res.status(401).json({ error: 'Integration token required' });
    }

    const token = await IntegrationToken.findOne({ tokenHash: hashToken(raw), revokedAt: null });
    if (!token) {
      return res.status(401).json({ error: 'Invalid or revoked token' });
    }
    if (!token.scopes.includes(scope)) {
      return res.status(403).json({ error: `Token lacks the ${scope} scope` });
    }

    const access = await tokenAccess(token);
    if (access.error) return res.status(403).json({ error: access.error });

    req.integration = { token, list: access.list };
    // Best effort: a failed timestamp write shouldn't fail the request.
    IntegrationToken.updateOne({ _id: token._id }, { $set: { lastUsedAt: new Date() } }).catch(() => {});
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { requireIntegrationScope };
