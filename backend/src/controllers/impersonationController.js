const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { generateTokens } = require('../middleware/auth');

const MAX_SESSIONS = 10;
const PERSONA_FIELDS = 'name email role';

// GET /impersonation/personas — the seeded persona accounts an admin may view as.
const listPersonas = async (req, res, next) => {
  try {
    const personas = await User.find({ isPersona: true, disabledAt: null }).select(PERSONA_FIELDS).sort({ name: 1 });
    res.json({ personas });
  } catch (error) {
    next(error);
  }
};

// POST /impersonation/personas/:userId — a session as that persona. Only persona
// accounts; the real admin is recorded on the tokens and in the audit log.
const impersonate = async (req, res, next) => {
  try {
    const adminId = req.impersonatedBy || req.user._id;
    const target = await User.findOne({ _id: req.params.userId, isPersona: true, disabledAt: null }).select('+refreshTokens');
    if (!target) return res.status(404).json({ error: 'Persona not found' });

    const { accessToken, refreshToken } = generateTokens(target._id, 'web', { impersonatedBy: String(adminId) });
    target.refreshTokens = [...(target.refreshTokens || []), refreshToken].slice(-MAX_SESSIONS);
    await target.save();
    await AuditLog.create({ actor: adminId, action: 'user.impersonate', target: target._id, ip: req.ip });

    res.json({ user: target.toJSON(), accessToken, refreshToken });
  } catch (error) {
    next(error);
  }
};

module.exports = { listPersonas, impersonate };
