const config = require('../config');

// Error carrying an HTTP status so controllers can translate it directly.
class InvitationError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Build the shareable link(s) for an invitation token. Prefers a hosted web URL
// (which can redirect installed apps and offer a download fallback); otherwise
// falls back to the custom deep-link scheme.
function buildInviteUrls(token) {
  const deepLink = `${config.appScheme}://invite/${token}`;
  const webUrl = config.inviteWebBase
    ? `${config.inviteWebBase.replace(/\/$/, '')}/invite/${token}`
    : deepLink;
  return { deepLink, webUrl };
}

module.exports = { InvitationError, buildInviteUrls };
