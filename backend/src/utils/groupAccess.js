const Group = require('../models/Group');

const USER_FIELDS = 'name email';
const sameId = (a, b) => String(a && a._id ? a._id : a) === String(b && b._id ? b._id : b);

/** Loads the group (users populated) and checks the caller belongs to it; sends 404/403 and returns null otherwise. */
async function memberGroup(req, res) {
  const group = await Group.findById(req.params.id).populate('users', USER_FIELDS);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return null;
  }
  if (!group.users.some((u) => sameId(u, req.userId))) {
    res.status(403).json({ error: 'Access denied' });
    return null;
  }
  return group;
}

module.exports = { memberGroup, sameId };
