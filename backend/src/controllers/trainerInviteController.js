const { findOwnedClient } = require('./trainerClientController');
const { InvitationError } = require('../utils/invitationCore');
const { issueTrainerInvite, revokeTrainerInvite } = require('../utils/trainerInviteService');

const handleInviteError = (error, res, next) => {
  if (error instanceof InvitationError) return res.status(error.status).json({ error: error.message });
  return next(error);
};

// POST /trainer/clients/:clientId/invite — (re)send the client's invite
const resendInvite = async (req, res, next) => {
  try {
    const client = await findOwnedClient(req, res);
    if (!client) return;
    const { invite, url, emailSent } = await issueTrainerInvite(client, req.user);
    res.status(201).json({ invite, inviteUrl: url, emailSent });
  } catch (error) {
    handleInviteError(error, res, next);
  }
};

// DELETE /trainer/clients/:clientId/invite — revoke a pending invite
const revokeInvite = async (req, res, next) => {
  try {
    const client = await findOwnedClient(req, res);
    if (!client) return;
    res.json({ invite: await revokeTrainerInvite(client) });
  } catch (error) {
    handleInviteError(error, res, next);
  }
};

module.exports = { resendInvite, revokeInvite };
