const User = require('../models/User');
const { generateTokens, verifyRefreshToken } = require('../middleware/auth');
const { createAccount, issueSession } = require('../utils/accountSetup');
const { attachInvitationAtSignup } = require('../utils/invitationService');

// Coach signup with an email that already has an account: upgrade it, but only
// with that account's password (proves ownership; responds like a login).
async function upgradeToCoach(existing, password, clientType, res) {
  if (!(await existing.comparePassword(password))) {
    return res.status(401).json({
      error: 'This email already has an account. Enter its password to upgrade it to a coach account.',
    });
  }
  if (existing.disabledAt) {
    return res.status(403).json({ error: 'This account has been disabled. Contact support.' });
  }
  existing.role = 'coach';
  const { accessToken, refreshToken } = await issueSession(existing, clientType);
  return res.json({ user: existing.toJSON(), accessToken, refreshToken, upgraded: true });
}

// Register new user. `role: 'coach'` comes from the web coach signup form
// (payment will be required here once coaching is a paid feature).
const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, clientType, inviteToken, role = 'member' } = req.body;

    const existingUser = await User.findOne({ email }).select('+password');
    if (existingUser) {
      if (role === 'coach') return upgradeToCoach(existingUser, password, clientType, res);
      return res.status(400).json({ error: 'Email already registered' });
    }

    if (!name) return res.status(400).json({ error: 'Name is required' });
    const { user, accessToken, refreshToken } = await createAccount({ name, email, password, phone, role }, clientType);

    // Redeem an invitation the user arrived via (contact request or group join).
    // Best-effort — a bad/expired token must not block account creation.
    if (inviteToken) {
      await attachInvitationAtSignup(inviteToken, user._id);
    }

    res.status(201).json({
      user: user.toJSON(),
      accessToken,
      refreshToken,
    });
  } catch (error) {
    next(error);
  }
};

// Login user
const login = async (req, res, next) => {
  try {
    const { email, password, clientType } = req.body;

    // Find user with password
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    if (user.disabledAt) {
      return res.status(403).json({ error: 'This account has been disabled. Contact support.' });
    }

    const { accessToken, refreshToken } = await issueSession(user, clientType);

    res.json({
      user: user.toJSON(),
      accessToken,
      refreshToken,
    });
  } catch (error) {
    next(error);
  }
};

// Refresh access token
const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);

    // Find user and verify the token is in their active sessions
    const user = await User.findById(decoded.userId).select('+refreshTokens');
    if (!user || user.disabledAt || !(user.refreshTokens || []).includes(refreshToken)) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    // Rotate: replace old token with new one (other device sessions unaffected)
    const tokens = generateTokens(
      user._id,
      decoded.clientType,
      decoded.impersonatedBy ? { impersonatedBy: decoded.impersonatedBy } : {}
    );
    user.refreshTokens = (user.refreshTokens || [])
      .filter(t => t !== refreshToken)
      .concat(tokens.refreshToken);
    await user.save();

    res.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Refresh token expired' });
    }
    next(error);
  }
};

// Logout user — removes only the calling device's refresh token
const logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      await User.updateOne({ _id: req.user._id }, { $pull: { refreshTokens: refreshToken } });
    } else {
      await User.updateOne({ _id: req.user._id }, { $set: { refreshTokens: [] } });
    }
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

// Get current user
const me = async (req, res) => {
  res.json({ user: req.user });
};

module.exports = {
  register,
  login,
  refresh,
  logout,
  me,
};
