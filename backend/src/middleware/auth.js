const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');

// Verify access token
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, config.jwt.secret);

    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    if (user.disabledAt) {
      return res.status(401).json({ error: 'Account disabled' });
    }

    req.user = user;
    req.userId = user._id;
    // Set on persona sessions an admin started (docs/development/personas.md#impersonation)
    req.impersonatedBy = decoded.impersonatedBy || null;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Generate tokens — pass clientType 'mobile' for longer-lived mobile sessions.
// `claims` rides along on both tokens (e.g. `impersonatedBy`) and survives refresh.
const generateTokens = (userId, clientType = 'web', claims = {}) => {
  const isMobile = clientType === 'mobile';
  const accessToken = jwt.sign(
    { userId, clientType, ...claims },
    config.jwt.secret,
    { expiresIn: isMobile ? config.jwt.mobileExpiresIn : config.jwt.expiresIn }
  );

  const refreshToken = jwt.sign(
    { userId, clientType, ...claims },
    config.jwt.refreshSecret,
    { expiresIn: isMobile ? config.jwt.mobileRefreshExpiresIn : config.jwt.refreshExpiresIn }
  );

  return { accessToken, refreshToken };
};

// Verify refresh token
const verifyRefreshToken = (token) => {
  return jwt.verify(token, config.jwt.refreshSecret);
};

module.exports = {
  authenticate,
  generateTokens,
  verifyRefreshToken,
};
