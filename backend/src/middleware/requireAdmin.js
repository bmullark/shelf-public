const User = require('../models/User');

// Use after `authenticate`. Admin rights come only from User.isAdmin, which no API sets.
const requireAdmin = (req, res, next) => {
  if (!req.user?.isAdmin) return res.status(403).json({ error: 'Admin access required' });
  return next();
};

// Admins, or a persona session started by an admin who is still an active admin
// (so they can switch persona or return without signing in again).
const requireAdminOrImpersonating = async (req, res, next) => {
  try {
    if (req.user?.isAdmin) return next();
    if (req.impersonatedBy) {
      const admin = await User.findById(req.impersonatedBy).select('isAdmin disabledAt');
      if (admin?.isAdmin && !admin.disabledAt) return next();
    }
    return res.status(403).json({ error: 'Admin access required' });
  } catch (error) {
    return next(error);
  }
};

module.exports = { requireAdmin, requireAdminOrImpersonating };
