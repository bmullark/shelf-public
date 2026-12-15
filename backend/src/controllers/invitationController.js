const Invitation = require('../models/Invitation');
const Group = require('../models/Group');
const User = require('../models/User');
const {
  buildInviteUrls,
  sendInvitationEmail,
  redeemInvitation,
  declineInvitation: declineInvitationByToken,
  pendingInvitationsFor,
  InvitationError,
} = require('../utils/invitationService');

const toPreview = (invitation) => ({
  token: invitation.token,
  type: invitation.type,
  status: invitation.status,
  expired: invitation.isExpired,
  invitedBy: invitation.invitedBy
    ? { name: invitation.invitedBy.name, image_url: invitation.invitedBy.image_url }
    : null,
  group: invitation.group ? { name: invitation.group.name, type: invitation.group.type } : null,
});

const sendInvitationError = (error, res, next) => {
  if (error instanceof InvitationError) return res.status(error.status).json({ error: error.message });
  return next(error);
};

// Create a shareable invitation (contact or group). Returns the token + links.
// Email is not sent here — link/QR sharing is handled by the client; email is Phase 2.
const createInvitation = async (req, res, next) => {
  try {
    const { type, groupId, email, phone, channel } = req.body;

    if (type === 'group') {
      const group = await Group.findById(groupId);
      if (!group) {
        return res.status(404).json({ error: 'Group not found' });
      }
      if (!group.admins.some((a) => a.toString() === req.userId.toString())) {
        return res.status(403).json({ error: 'Only group admins can invite members' });
      }
    }

    // Resolve an existing user from the target email so redemption can link cleanly
    let recipient;
    if (email) {
      const existing = await User.findOne({ email: email.trim().toLowerCase() });
      if (existing) recipient = existing._id;
    }

    const invitation = await Invitation.create({
      type,
      channel: channel || 'link',
      invitedBy: req.userId,
      group: type === 'group' ? groupId : undefined,
      email,
      phone,
      recipient,
    });

    // Deliver the invite email when targeting an address — failure to send must not
    // fail invitation creation (the link is still returned for manual sharing).
    let emailSent = false;
    if (invitation.email) {
      try {
        const result = await sendInvitationEmail(invitation);
        emailSent = !result?.skipped;
      } catch (err) {
        console.error('Failed to send invitation email:', err.message);
      }
    }

    const urls = buildInviteUrls(invitation.token);
    res.status(201).json({
      invitation: {
        _id: invitation._id,
        token: invitation.token,
        type: invitation.type,
        status: invitation.status,
        expiresAt: invitation.expiresAt,
      },
      emailSent,
      ...urls,
    });
  } catch (error) {
    next(error);
  }
};

// Public preview of an invitation — no auth so a recipient can see who invited them
// before deciding to sign up.
const getInvitation = async (req, res, next) => {
  try {
    const invitation = await Invitation.findOne({ token: req.params.token })
      .populate('invitedBy', 'name image_url')
      .populate('group', 'name type');

    if (!invitation) {
      return res.status(404).json({ error: 'Invitation not found' });
    }

    res.json({ invitation: toPreview(invitation) });
  } catch (error) {
    next(error);
  }
};

// Redeem an invitation for the authenticated user.
const acceptInvitation = async (req, res, next) => {
  try {
    const result = await redeemInvitation(req.params.token, req.userId);
    res.json({ message: 'Invitation accepted', ...result });
  } catch (error) {
    sendInvitationError(error, res, next);
  }
};

// Decline an invitation for the authenticated user.
const declineInvitation = async (req, res, next) => {
  try {
    const result = await declineInvitationByToken(req.params.token);
    res.json({ message: 'Invitation declined', ...result });
  } catch (error) {
    sendInvitationError(error, res, next);
  }
};

// Pending coaching invitations for the signed-in user (shown on Today).
const getPendingInvitations = async (req, res, next) => {
  try {
    const invitations = await pendingInvitationsFor(req.user);
    res.json({ invitations: invitations.map(toPreview) });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createInvitation,
  getInvitation,
  acceptInvitation,
  declineInvitation,
  getPendingInvitations,
};
