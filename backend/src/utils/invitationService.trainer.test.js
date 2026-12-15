jest.mock('../models/Invitation', () => ({ findOne: jest.fn() }));
jest.mock('./trainerInviteService', () => ({ acceptTrainerInvitation: jest.fn() }));

const Invitation = require('../models/Invitation');
const { acceptTrainerInvitation } = require('./trainerInviteService');
const { attachInvitationAtSignup, declineInvitation, redeemInvitation } = require('./invitationService');

const trainerInvite = (over = {}) => ({
  type: 'trainer',
  status: 'pending',
  isExpired: false,
  invitedBy: 'trainer',
  isRedeemable() {
    return this.status === 'pending' && !this.isExpired;
  },
  save: jest.fn(),
  ...over,
});

beforeEach(() => jest.clearAllMocks());

describe('attachInvitationAtSignup', () => {
  it('attaches a trainer invite to the new account without accepting it', async () => {
    const inv = trainerInvite();
    Invitation.findOne.mockResolvedValue(inv);
    await attachInvitationAtSignup('tok', 'u1');
    expect(inv.recipient).toBe('u1');
    expect(inv.status).toBe('pending');
    expect(acceptTrainerInvitation).not.toHaveBeenCalled();
  });
});

describe('redeemInvitation (trainer)', () => {
  it('links the relationship and reports its id', async () => {
    const inv = trainerInvite();
    Invitation.findOne.mockResolvedValue(inv);
    acceptTrainerInvitation.mockResolvedValue({ _id: 'c1' });
    const result = await redeemInvitation('tok', 'u1');
    expect(result).toMatchObject({ type: 'trainer', trainerClientId: 'c1' });
    expect(inv).toMatchObject({ status: 'accepted', acceptedBy: 'u1' });
  });

  it('stops a trainer accepting their own invite', async () => {
    Invitation.findOne.mockResolvedValue(trainerInvite());
    await expect(redeemInvitation('tok', 'trainer')).rejects.toMatchObject({ status: 400 });
  });
});

describe('declineInvitation', () => {
  it('declines a pending invite and refuses a used one', async () => {
    const inv = trainerInvite();
    Invitation.findOne.mockResolvedValue(inv);
    await declineInvitation('tok');
    expect(inv.status).toBe('declined');

    Invitation.findOne.mockResolvedValue(trainerInvite({ status: 'accepted' }));
    await expect(declineInvitation('tok')).rejects.toMatchObject({ status: 410 });
  });
});
