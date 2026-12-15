const Invitation = require('../models/Invitation');
const TrainerClient = require('../models/TrainerClient');
const User = require('../models/User');
const { InvitationError, buildInviteUrls } = require('./invitationCore');
const { sendTrainerInviteEmail } = require('./emailService');
const { sendTrainerInvitationNotification } = require('./trainerNotifications');

// Trainer → client invitations (docs/future/trainer-client-invites.md). A client
// is linked to the trainer only when they accept; until then the trainer sees the
// invite's status and can resend or revoke it.

const RESEND_COOLDOWN_MS = 60 * 1000;

/** The trainer-facing view of an invitation: pending · expired · declined · revoked · accepted. */
function summarizeInvite(invitation) {
  if (!invitation) return null;
  const status = invitation.status === 'pending' && invitation.isExpired ? 'expired' : invitation.status;
  return { status, sentAt: invitation.createdAt, expiresAt: invitation.expiresAt };
}

const latestInvitation = (trainerClientId) =>
  Invitation.findOne({ type: 'trainer', trainerClient: trainerClientId }).sort({ createdAt: -1 });

/** Latest invite summary per not-yet-linked client, keyed by TrainerClient id. */
async function inviteSummaries(clients) {
  const ids = clients.filter((c) => !c.clientUser).map((c) => c._id);
  const map = new Map();
  if (ids.length === 0) return map;
  const invites = await Invitation.find({ type: 'trainer', trainerClient: { $in: ids } }).sort({ createdAt: -1 });
  for (const invite of invites) {
    const key = invite.trainerClient.toString();
    if (!map.has(key)) map.set(key, summarizeInvite(invite));
  }
  return map;
}

/**
 * Send (or re-send) a client's invite: revokes any pending one, creates a fresh
 * token, emails it and, for existing users, adds an in-app/push notification.
 * Email or push failures never fail the call; the link is returned for sharing.
 */
async function issueTrainerInvite(client, trainer) {
  if (!client.email) throw new InvitationError(400, 'Add an email address to invite this client');
  if (client.clientUser) throw new InvitationError(409, 'This client has already accepted');

  const previous = await latestInvitation(client._id);
  if (previous?.status === 'pending' && Date.now() - previous.createdAt.getTime() < RESEND_COOLDOWN_MS) {
    throw new InvitationError(429, 'An invite was just sent. Try again in a minute.');
  }
  await Invitation.updateMany(
    { type: 'trainer', trainerClient: client._id, status: 'pending' },
    { status: 'revoked' }
  );

  const recipient = await User.findOne({ email: client.email }).select('_id');
  const invitation = await Invitation.create({
    type: 'trainer',
    channel: 'email',
    invitedBy: trainer._id,
    trainerClient: client._id,
    email: client.email,
    recipient: recipient ? recipient._id : undefined,
  });
  const { webUrl } = buildInviteUrls(invitation.token);

  let emailSent = false;
  try {
    const result = await sendTrainerInviteEmail({
      to: client.email,
      trainerName: trainer.name,
      url: webUrl,
      hasAccount: Boolean(recipient),
    });
    emailSent = !result?.skipped;
  } catch (err) {
    console.error('Failed to send trainer invite email:', err.message);
  }
  if (recipient) {
    sendTrainerInvitationNotification(recipient._id, trainer, invitation.token).catch((err) =>
      console.error('Trainer invite notification failed:', err.message)
    );
  }

  return { invite: summarizeInvite(invitation), url: webUrl, emailSent };
}

/** Revoke a client's pending invite; returns the updated summary. */
async function revokeTrainerInvite(client) {
  await Invitation.updateMany(
    { type: 'trainer', trainerClient: client._id, status: 'pending' },
    { status: 'revoked' }
  );
  return summarizeInvite(await latestInvitation(client._id));
}

/** Redemption branch: link the accepting user to the relationship and to each other's contacts. */
async function acceptTrainerInvitation(invitation, userId) {
  const client = await TrainerClient.findById(invitation.trainerClient);
  if (!client || client.status === 'archived') {
    throw new InvitationError(410, 'This coaching invitation is no longer available');
  }
  if (client.clientUser && client.clientUser.toString() !== userId.toString()) {
    throw new InvitationError(409, 'This coaching invitation was already accepted');
  }
  client.clientUser = userId;
  client.status = 'active';
  await client.save();
  await Promise.all([
    User.updateOne({ _id: userId }, { $addToSet: { contacts: client.trainer } }),
    User.updateOne({ _id: client.trainer }, { $addToSet: { contacts: userId } }),
  ]);
  return client;
}

module.exports = {
  RESEND_COOLDOWN_MS,
  summarizeInvite,
  inviteSummaries,
  issueTrainerInvite,
  revokeTrainerInvite,
  acceptTrainerInvitation,
};
