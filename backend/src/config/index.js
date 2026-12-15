require('dotenv').config();

module.exports = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/todoapp',
  jwt: {
    secret: process.env.JWT_SECRET,
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
    mobileExpiresIn: process.env.JWT_MOBILE_EXPIRES_IN || '30d',
    mobileRefreshExpiresIn: process.env.JWT_MOBILE_REFRESH_EXPIRES_IN || '90d',
  },
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  // Deep-link scheme + optional hosted web base used to build shareable invite links.
  // When INVITE_WEB_BASE is unset, links fall back to the custom scheme (app must be installed).
  appScheme: process.env.APP_SCHEME || 'shelf',
  inviteWebBase: process.env.INVITE_WEB_BASE || '',
  appName: process.env.APP_NAME || 'Shelf',
  // Transactional email via Resend. Without RESEND_API_KEY, emailService is a no-op
  // (logs and skips) so dev/test run without external calls. `onboarding@resend.dev`
  // is Resend's shared test sender (delivers only to your own account email until a
  // domain is verified).
  resend: {
    apiKey: process.env.RESEND_API_KEY || '',
    from: process.env.EMAIL_FROM || 'Shelf <onboarding@resend.dev>',
  },
};
