const User = require('../models/User');
const Group = require('../models/Group');
const Notification = require('../models/Notification');
const Invitation = require('../models/Invitation');
const {
  sendContactInvitationNotification,
} = require('../utils/notificationService');
const { sendInvitationEmail } = require('../utils/invitationService');
const { hashPhone } = require('../utils/contactHash');
const { onboardingCompletion } = require('../utils/onboarding');
const { endCircleBetween } = require('../utils/circleService');

// Get current user profile
const getProfile = async (req, res) => {
  const user = await User.findById(req.userId)
    .populate('contacts', 'name email')
    .populate('groups', 'name')
    .populate('pinnedLists', 'name');
  res.json({ user });
};

// Update current user profile
const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, onboarding } = req.body;
    const updates = onboarding ? onboardingCompletion(onboarding) : {};

    if (name) updates.name = name;
    if (phone !== undefined) {
      updates.phone = phone;
      // findByIdAndUpdate skips the pre-save hook, so keep the discovery hash in sync here.
      updates.phoneHash = hashPhone(phone) || null;
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      updates,
      { new: true, runValidators: true }
    ).populate('contacts', 'name email').populate('groups', 'name');

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

// Get user's contacts plus pending sent/received contact requests
const getContacts = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).populate('contacts', 'name email image_url');

    // Outgoing requests: contact_invitation notifications sent BY this user
    const sentInvites = await Notification.find({
      type: 'contact_invitation',
      'invitation.invitedBy': req.userId,
      'invitation.status': 'pending',
    })
      .populate('recipient', 'name email image_url')
      .sort({ createdAt: -1 });

    // Incoming requests: contact_invitation notifications TO this user
    const receivedInvites = await Notification.find({
      recipient: req.userId,
      type: 'contact_invitation',
      'invitation.status': 'pending',
    })
      .populate('invitation.invitedBy', 'name email image_url')
      .sort({ createdAt: -1 });

    res.json({
      contacts: user.contacts,
      sentRequests: sentInvites.map((n) => ({
        notificationId: n._id,
        user: n.recipient,
        sentAt: n.createdAt,
      })),
      receivedRequests: receivedInvites.map((n) => ({
        notificationId: n._id,
        user: n.invitation.invitedBy,
        receivedAt: n.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
};

// Send a contact request (creates a contact_invitation notification)
const requestContact = async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (userId === req.userId.toString()) {
      return res.status(400).json({ error: 'Cannot add yourself as a contact' });
    }

    const contactUser = await User.findById(userId);
    if (!contactUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    const me = await User.findById(req.userId);

    // Already mutual contacts
    if (me.contacts.some((id) => id.toString() === userId)) {
      return res.status(400).json({ error: 'User already in contacts' });
    }

    // Existing pending invite either direction
    const existing = await Notification.findOne({
      type: 'contact_invitation',
      'invitation.status': 'pending',
      $or: [
        { recipient: userId, 'invitation.invitedBy': req.userId },
        { recipient: req.userId, 'invitation.invitedBy': userId },
      ],
    });
    if (existing) {
      return res.status(400).json({ error: 'A contact request is already pending' });
    }

    await sendContactInvitationNotification(userId, me);

    res.json({ message: 'Contact request sent' });
  } catch (error) {
    next(error);
  }
};

// Send a contact request by email — looks up user, then delegates to requestContact path
const inviteContactByEmail = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const normalized = email.trim().toLowerCase();
    const target = await User.findOne({ email: normalized });

    if (!target) {
      // No account yet — create a token-based email invitation and send the link.
      // Redeemed when they sign up (or open the link on an installed app).
      const existingInvite = await Invitation.findOne({
        type: 'contact',
        invitedBy: req.userId,
        email: normalized,
        status: 'pending',
      });
      const invitation = existingInvite || await Invitation.create({
        type: 'contact',
        channel: 'email',
        invitedBy: req.userId,
        email: normalized,
      });

      let emailSent = false;
      try {
        const result = await sendInvitationEmail(invitation);
        emailSent = !result?.skipped;
      } catch (err) {
        console.error('Failed to send contact invite email:', err.message);
      }

      return res.json({
        message: emailSent
          ? `Invitation email sent to ${normalized}.`
          : `Invitation created for ${normalized}.`,
        invited: true,
        emailSent,
      });
    }

    if (target._id.toString() === req.userId.toString()) {
      return res.status(400).json({ error: 'Cannot add yourself as a contact' });
    }

    const me = await User.findById(req.userId);
    if (me.contacts.some((id) => id.toString() === target._id.toString())) {
      return res.status(400).json({ error: 'User already in contacts' });
    }

    const existing = await Notification.findOne({
      type: 'contact_invitation',
      'invitation.status': 'pending',
      $or: [
        { recipient: target._id, 'invitation.invitedBy': req.userId },
        { recipient: req.userId, 'invitation.invitedBy': target._id },
      ],
    });
    if (existing) {
      return res.status(400).json({ error: 'A contact request is already pending' });
    }

    await sendContactInvitationNotification(target._id, me);
    res.json({ message: 'Contact request sent', user: { _id: target._id, name: target.name, email: target.email } });
  } catch (error) {
    next(error);
  }
};

// Contact discovery — match hashed phone-book identifiers against registered
// users. The client sends SHA-256 digests (see mobile contactDiscovery util) so
// raw emails/phones from the address book never reach the server.
const MAX_DISCOVER_HASHES = 2000;

const discoverContacts = async (req, res, next) => {
  try {
    const emailHashes = Array.isArray(req.body.emailHashes) ? req.body.emailHashes : [];
    const phoneHashes = Array.isArray(req.body.phoneHashes) ? req.body.phoneHashes : [];

    // Guard against oversized payloads; keep only well-formed hex digests.
    const isHex = (h) => typeof h === 'string' && /^[a-f0-9]{64}$/.test(h);
    const emails = [...new Set(emailHashes.filter(isHex))].slice(0, MAX_DISCOVER_HASHES);
    const phones = [...new Set(phoneHashes.filter(isHex))].slice(0, MAX_DISCOVER_HASHES);

    if (emails.length === 0 && phones.length === 0) {
      return res.json({ matches: [] });
    }

    const users = await User.find({
      _id: { $ne: req.userId },
      $or: [
        { emailHash: { $in: emails } },
        { phoneHash: { $in: phones } },
      ],
    }).select('name email image_url emailHash phoneHash');

    // Emit one entry per matching hash so the client can map either the email or
    // the phone of a local contact back to the discovered user.
    const emailSet = new Set(emails);
    const phoneSet = new Set(phones);
    const matches = [];
    for (const user of users) {
      const summary = {
        _id: user._id,
        name: user.name,
        email: user.email,
        image_url: user.image_url,
      };
      if (user.emailHash && emailSet.has(user.emailHash)) {
        matches.push({ hash: user.emailHash, user: summary });
      }
      if (user.phoneHash && phoneSet.has(user.phoneHash)) {
        matches.push({ hash: user.phoneHash, user: summary });
      }
    }

    res.json({ matches });
  } catch (error) {
    next(error);
  }
};

// Remove a contact
const removeContact = async (req, res, next) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(req.userId);
    user.contacts = user.contacts.filter(id => id.toString() !== userId);
    await user.save();
    await endCircleBetween(req.userId, userId);

    const updatedUser = await User.findById(req.userId).populate('contacts', 'name email');
    res.json({ contacts: updatedUser.contacts });
  } catch (error) {
    next(error);
  }
};

// Search users by email (for adding contacts)
const searchUsers = async (req, res, next) => {
  try {
    const { email } = req.query;

    if (!email) {
      return res.status(400).json({ error: 'Email query required' });
    }

    const users = await User.find({
      email: { $regex: email, $options: 'i' },
      _id: { $ne: req.userId }, // Exclude current user
    }).select('name email').limit(10);

    res.json({ users });
  } catch (error) {
    next(error);
  }
};

// Get pinned lists
const getPinnedLists = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).populate('pinnedLists', 'name');
    res.json({ pinnedLists: user.pinnedLists || [] });
  } catch (error) {
    next(error);
  }
};

// Pin a list to home screen
const pinList = async (req, res, next) => {
  try {
    const { groupId } = req.params;

    // Check if group exists and user is a member
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: 'List not found' });
    }

    if (!group.users.some(u => u.toString() === req.userId.toString())) {
      return res.status(403).json({ error: 'You must be a member of this list to pin it' });
    }

    const user = await User.findById(req.userId);
    if (user.pinnedLists && user.pinnedLists.some(id => id.toString() === groupId)) {
      return res.status(400).json({ error: 'List already pinned' });
    }

    user.pinnedLists = user.pinnedLists || [];
    user.pinnedLists.push(groupId);
    await user.save();

    const updatedUser = await User.findById(req.userId).populate('pinnedLists', 'name');
    res.json({ pinnedLists: updatedUser.pinnedLists });
  } catch (error) {
    next(error);
  }
};

// Unpin a list from home screen
const unpinList = async (req, res, next) => {
  try {
    const { groupId } = req.params;

    const user = await User.findById(req.userId);
    user.pinnedLists = (user.pinnedLists || []).filter(id => id.toString() !== groupId);
    await user.save();

    const updatedUser = await User.findById(req.userId).populate('pinnedLists', 'name');
    res.json({ pinnedLists: updatedUser.pinnedLists });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getContacts,
  requestContact,
  inviteContactByEmail,
  discoverContacts,
  removeContact,
  searchUsers,
  getPinnedLists,
  pinList,
  unpinList,
};
