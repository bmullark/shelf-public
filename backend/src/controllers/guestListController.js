const List = require('../models/List');
const Task = require('../models/Task');
const IntegrationToken = require('../models/IntegrationToken');
const { generateToken, toTokenSummary } = require('../utils/integrationTokens');
const { upsertGuests } = require('../utils/guestSync');

const idsExcept = (ids, exclude) => {
  const out = new Set(ids.map(String));
  out.delete(String(exclude));
  return [...out];
};

/** Loads the list and checks the caller administers it. Sends the error response itself. */
const loadAdminList = async (req, res) => {
  const list = await List.findById(req.params.id);
  if (!list || list.archivedAt) {
    res.status(404).json({ error: 'List not found' });
    return null;
  }
  if (!list.isAdmin(req.user._id)) {
    res.status(403).json({ error: 'Only list admins can do this' });
    return null;
  }
  return list;
};

/**
 * POST /lists/:id/guest-list — gives an event a guest list: a `guests` list
 * shared with the event's people, opened from a "Guest list" row on the event.
 */
const createGuestList = async (req, res, next) => {
  try {
    const event = await loadAdminList(req, res);
    if (!event) return;
    if (event.type !== 'event') {
      return res.status(400).json({ error: 'Only events have a guest list' });
    }

    const links = await Task.find({ list: event._id, subList: { $ne: null }, archivedAt: null })
      .populate('subList', 'type archivedAt');
    const existing = links.find((t) => t.subList?.type === 'guests' && !t.subList.archivedAt);
    if (existing) {
      return res.status(409).json({ error: 'This event already has a guest list', listId: existing.subList._id });
    }

    const me = req.user._id;
    const guests = await List.create({
      name: `${event.name} guests`,
      type: 'guests',
      color: event.color,
      owner: me,
      members: idsExcept([event.owner, ...event.members], me),
      admins: idsExcept([event.owner, ...event.admins], me),
      settings: { completionBehavior: 'keep_visible', trackHistory: false },
      parentList: event._id,
    });
    const task = await Task.create({ title: 'Guest list', list: event._id, owner: me, subList: guests._id });

    res.status(201).json({ list: guests, task });
  } catch (error) {
    next(error);
  }
};

/** GET /lists/:id/integration-tokens — the list's active tokens (never the secrets). */
const listTokens = async (req, res, next) => {
  try {
    const list = await loadAdminList(req, res);
    if (!list) return;
    const tokens = await IntegrationToken.find({ list: list._id, revokedAt: null }).sort({ createdAt: -1 });
    res.json({ tokens: tokens.map(toTokenSummary) });
  } catch (error) {
    next(error);
  }
};

/** POST /lists/:id/integration-tokens — returns the plaintext token once. */
const createToken = async (req, res, next) => {
  try {
    const list = await loadAdminList(req, res);
    if (!list) return;
    if (list.type !== 'guests') {
      return res.status(400).json({ error: 'Integration tokens are only available on guest lists' });
    }
    const { token, tokenHash, prefix } = generateToken();
    const doc = await IntegrationToken.create({
      name: req.body.name,
      owner: req.user._id,
      list: list._id,
      scopes: ['guests:write'],
      tokenHash,
      prefix,
    });
    res.status(201).json({ token, integrationToken: toTokenSummary(doc) });
  } catch (error) {
    next(error);
  }
};

/** DELETE /lists/:id/integration-tokens/:tokenId — revokes immediately. */
const revokeToken = async (req, res, next) => {
  try {
    const list = await loadAdminList(req, res);
    if (!list) return;
    const doc = await IntegrationToken.findOneAndUpdate(
      { _id: req.params.tokenId, list: list._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
      { new: true }
    );
    if (!doc) return res.status(404).json({ error: 'Token not found' });
    res.json({ integrationToken: toTokenSummary(doc) });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /integrations/guests — token-authenticated upsert of guests on the
 * token's list (see middleware/integrationAuth).
 */
const syncGuests = async (req, res, next) => {
  try {
    const { token, list } = req.integration;
    if (!list || list.type !== 'guests') {
      return res.status(400).json({ error: 'The token’s list is not a guest list' });
    }
    const result = await upsertGuests({ listId: list._id, ownerId: token.owner, rows: req.body.guests });
    res.json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = { createGuestList, listTokens, createToken, revokeToken, syncGuests };
