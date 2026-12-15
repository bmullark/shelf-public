const mongoose = require('mongoose');
const crypto = require('crypto');

// Token-based invitation. Unlike a contact_invitation Notification (which requires
// an existing recipient User), an Invitation is addressable by a shareable token and
// can target someone who has not signed up yet. Redeemed via link/QR, or at signup.
const INVITE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const invitationSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      unique: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['contact', 'group', 'trainer'],
      required: true,
    },
    channel: {
      type: String,
      enum: ['link', 'email', 'qr', 'in_app'],
      default: 'link',
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Inviter is required'],
      index: true,
    },
    // Group invitations only
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
    },
    // Trainer invitations only — the relationship the client is asked to accept
    trainerClient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainerClient',
      index: true,
    },
    // Optional target — link invites may have neither
    email: {
      type: String,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    // Set when the target resolves to an existing user
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'expired', 'revoked'],
      default: 'pending',
    },
    acceptedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + INVITE_TTL_MS),
    },
  },
  { timestamps: true }
);

invitationSchema.index({ email: 1, status: 1 });

invitationSchema.statics.generateToken = function () {
  return crypto.randomBytes(24).toString('base64url');
};

// Assign a token before validation if one wasn't supplied
invitationSchema.pre('validate', function (next) {
  if (!this.token) {
    this.token = this.constructor.generateToken();
  }
  if (this.type === 'group' && !this.group) {
    return next(new Error('Group invitations require a group'));
  }
  if (this.type === 'trainer' && !this.trainerClient) {
    return next(new Error('Trainer invitations require a trainerClient'));
  }
  next();
});

invitationSchema.virtual('isExpired').get(function () {
  return !!this.expiresAt && this.expiresAt.getTime() < Date.now();
});

// An invitation can be redeemed only while pending and unexpired
invitationSchema.methods.isRedeemable = function () {
  return this.status === 'pending' && !this.isExpired;
};

module.exports = mongoose.model('Invitation', invitationSchema);
module.exports.INVITE_TTL_MS = INVITE_TTL_MS;
