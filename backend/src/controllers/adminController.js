const User = require('../models/User');
const List = require('../models/List');
const TrainerClient = require('../models/TrainerClient');
const AuditLog = require('../models/AuditLog');
const { planAdminUserUpdate, AdminUpdateError } = require('../utils/adminUserUpdate');

const PAGE_SIZE = 25;
const SUMMARY_FIELDS = 'name email role isAdmin disabledAt subscription createdAt lastActive';
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /admin/users?search=&page=
const listUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const search = String(req.query.search || '').trim();
    const filter = search
      ? { $or: [{ name: new RegExp(escapeRegex(search), 'i') }, { email: new RegExp(escapeRegex(search), 'i') }] }
      : {};
    const [users, total] = await Promise.all([
      User.find(filter).select(SUMMARY_FIELDS).sort({ createdAt: -1 }).skip((page - 1) * PAGE_SIZE).limit(PAGE_SIZE),
      User.countDocuments(filter),
    ]);
    res.json({ users, total, page, pageSize: PAGE_SIZE });
  } catch (error) {
    next(error);
  }
};

// GET /admin/users/:userId — profile, usage counts and audit trail
const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId).select(`${SUMMARY_FIELDS} phone verified_email`);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const [listsOwned, clients, audit] = await Promise.all([
      List.countDocuments({ owner: user._id, archivedAt: null }),
      TrainerClient.countDocuments({ trainer: user._id, status: { $ne: 'archived' } }),
      AuditLog.find({ target: user._id }).sort({ createdAt: -1 }).limit(50).populate('actor', 'name email'),
    ]);
    res.json({ user, stats: { listsOwned, clients }, audit });
  } catch (error) {
    next(error);
  }
};

// PATCH /admin/users/:userId { name?, email?, role?, disabled? }
const updateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId).select('+refreshTokens');
    if (!user) return res.status(404).json({ error: 'User not found' });

    const { set, changes, revokeSessions } = planAdminUserUpdate(user, req.body, req.user._id);
    if (set.email && set.email !== user.email && (await User.exists({ email: set.email }))) {
      return res.status(409).json({ error: 'Another account already uses that email' });
    }

    user.set(set);
    if (revokeSessions) {
      user.refreshTokens = [];
      user.pushTokens = [];
    }
    await user.save();
    if (Object.keys(changes).length) {
      await AuditLog.create({ actor: req.user._id, action: 'user.update', target: user._id, changes, ip: req.ip });
    }
    res.json({ user: await User.findById(user._id).select(`${SUMMARY_FIELDS} phone verified_email`) });
  } catch (error) {
    if (error instanceof AdminUpdateError) return res.status(error.status).json({ error: error.message });
    next(error);
  }
};

module.exports = { listUsers, getUser, updateUser };
