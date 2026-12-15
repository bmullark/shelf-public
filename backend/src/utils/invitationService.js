const Invitation = require('../models/Invitation');
const User = require('../models/User');
const Group = require('../models/Group');
const List = require('../models/List');
const { sendInviteEmail } = require('./emailService');
const { InvitationError, buildInviteUrls } = require('./invitationCore');
const { acceptTrainerInvitation } = require('./trainerInviteService');

// Add a user to a group and propagate membership to the group's lists.
// Mirrors groupController.addUserToGroup so link-joins behave like admin-adds.
async function addUserToGroupLists(group, userId) {
  const groupLists = await List.find({ group: group._id });
  if (groupLists.length === 0) return;
  const listIds = groupLists.map((l) => l._id);
  await List.updateMany(
    { _id: { $in: listIds }, members: { $ne: userId } },
    { $addToSet: { members: userId } }
  );
  await User.findByIdAndUpdate(userId, { $addToSet: { lists: { $each: listIds } } });
}

// Redeem an invitation on behalf of userId. Idempotent: re-accepting an invitation
// the user already redeemed resolves successfully. Throws InvitationError otherwise.
async function redeemInvitation(token, userId) {
  const invitation = await Invitation.findOne({ token });
  if (!invitation) {
    throw new InvitationError(404, 'Invitation not found');
  }

  const userIdStr = userId.toString();
  const alreadyAcceptedByUser =
    invitation.status === 'accepted' && invitation.acceptedBy?.toString() === userIdStr;

  if (!invitation.isRedeemable() && !alreadyAcceptedByUser) {
    const reason = invitation.isExpired ? 'expired' : invitation.status;
    throw new InvitationError(410, `This invitation is ${reason}`);
  }

  if (invitation.invitedBy.toString() === userIdStr && invitation.type !== 'group') {
    throw new InvitationError(400, 'You cannot accept your own invitation');
  }

  let trainerClientId;
  if (invitation.type === 'contact') {
    await acceptContactInvitation(invitation, userId);
  } else if (invitation.type === 'trainer') {
    trainerClientId = (await acceptTrainerInvitation(invitation, userId))._id.toString();
  } else {
    await acceptGroupInvitation(invitation, userId);
  }

  if (!alreadyAcceptedByUser) {
    invitation.status = 'accepted';
    invitation.acceptedBy = userId;
    await invitation.save();
  }

  return {
    type: invitation.type,
    groupId: invitation.group ? invitation.group.toString() : undefined,
    trainerClientId,
    invitedBy: invitation.invitedBy.toString(),
  };
}

// Decline a pending invitation. The token is the credential, as for accepting.
async function declineInvitation(token) {
  const invitation = await Invitation.findOne({ token });
  if (!invitation) throw new InvitationError(404, 'Invitation not found');
  if (!invitation.isRedeemable()) {
    throw new InvitationError(410, `This invitation is ${invitation.isExpired ? 'expired' : invitation.status}`);
  }
  invitation.status = 'declined';
  await invitation.save();
  return { type: invitation.type };
}

async function acceptContactInvitation(invitation, userId) {
  const inviterId = invitation.invitedBy;
  const [me, inviter] = await Promise.all([
    User.findById(userId),
    User.findById(inviterId),
  ]);
  if (!inviter) {
    throw new InvitationError(404, 'Inviter no longer exists');
  }
  // Mutual add — idempotent
  if (!me.contacts.some((id) => id.toString() === inviterId.toString())) {
    me.contacts.push(inviterId);
    await me.save();
  }
  if (!inviter.contacts.some((id) => id.toString() === userId.toString())) {
    inviter.contacts.push(userId);
    await inviter.save();
  }
}

async function acceptGroupInvitation(invitation, userId) {
  const group = await Group.findById(invitation.group);
  if (!group) {
    throw new InvitationError(404, 'Group no longer exists');
  }
  if (!group.users.some((u) => u.toString() === userId.toString())) {
    group.users.push(userId);
    await group.save();
    await User.findByIdAndUpdate(userId, { $addToSet: { groups: group._id } });
    await addUserToGroupLists(group, userId);
  }
}

// Send the invite email for an invitation that targets an email address.
// Resolves inviter + group names and delivers the shareable link.
async function sendInvitationEmail(invitation) {
  if (!invitation.email) return { skipped: true };
  const inviter = await User.findById(invitation.invitedBy).select('name');
  let groupName;
  if (invitation.type === 'group' && invitation.group) {
    const group = await Group.findById(invitation.group).select('name');
    groupName = group?.name;
  }
  const { webUrl } = buildInviteUrls(invitation.token);
  return sendInviteEmail({
    to: invitation.email,
    inviterName: inviter?.name,
    type: invitation.type,
    groupName,
    url: webUrl,
  });
}

// Signup with an invite token. Contact/group invites are redeemed straight away;
// a trainer invite is only attached to the new account so the client accepts it
// explicitly (it then shows up in GET /invitations/pending). Never fatal.
async function attachInvitationAtSignup(token, userId) {
  try {
    const invitation = await Invitation.findOne({ token });
    if (invitation?.type === 'trainer') {
      if (invitation.isRedeemable()) {
        invitation.recipient = userId;
        await invitation.save();
      }
      return null;
    }
  } catch (error) {
    console.error('Failed to attach invitation at signup:', error.message);
    return null;
  }
  return redeemInvitationSafe(token, userId);
}

// Pending trainer invitations addressed to this user (by account or by email).
async function pendingInvitationsFor(user) {
  return Invitation.find({
    type: 'trainer',
    status: 'pending',
    expiresAt: { $gt: new Date() },
    $or: [{ recipient: user._id }, ...(user.email ? [{ email: user.email.toLowerCase() }] : [])],
  })
    .populate('invitedBy', 'name image_url')
    .sort({ createdAt: -1 });
}

// Best-effort redemption used during signup — never fatal to account creation.
async function redeemInvitationSafe(token, userId) {
  try {
    return await redeemInvitation(token, userId);
  } catch (error) {
    console.error('Failed to redeem invitation at signup:', error.message);
    return null;
  }
}

module.exports = {
  InvitationError,
  buildInviteUrls,
  sendInvitationEmail,
  redeemInvitation,
  redeemInvitationSafe,
  declineInvitation,
  attachInvitationAtSignup,
  pendingInvitationsFor,
};
