jest.mock('../models/Invitation', () => ({ findOne: jest.fn(), find: jest.fn(), updateMany: jest.fn(), create: jest.fn() }));
jest.mock('../models/TrainerClient', () => ({ findById: jest.fn() }));
jest.mock('../models/User', () => ({ findOne: jest.fn(), updateOne: jest.fn() }));
jest.mock('./emailService', () => ({ sendTrainerInviteEmail: jest.fn() }));
jest.mock('./trainerNotifications', () => ({ sendTrainerInvitationNotification: jest.fn() }));

const Invitation = require('../models/Invitation');
const TrainerClient = require('../models/TrainerClient');
const User = require('../models/User');
const { sendTrainerInviteEmail } = require('./emailService');
const { sendTrainerInvitationNotification } = require('./trainerNotifications');
const {
  summarizeInvite,
  inviteSummaries,
  issueTrainerInvite,
  revokeTrainerInvite,
  acceptTrainerInvitation,
} = require('./trainerInviteService');

const trainer = { _id: 'trainer', name: 'Jordan' };
const sortable = (value) => ({ sort: jest.fn().mockResolvedValue(value) });
const selectable = (value) => ({ select: jest.fn().mockResolvedValue(value) });
const invite = (over = {}) => ({
  token: 'tok',
  status: 'pending',
  isExpired: false,
  createdAt: new Date('2026-11-01'),
  expiresAt: new Date('2026-12-01'),
  ...over,
});

beforeEach(() => {
  jest.clearAllMocks();
  Invitation.updateMany.mockResolvedValue({});
  Invitation.findOne.mockReturnValue(sortable(null));
  Invitation.create.mockImplementation(async (doc) => invite({ ...doc, createdAt: new Date() }));
  sendTrainerInviteEmail.mockResolvedValue({ id: 'email' });
  sendTrainerInvitationNotification.mockResolvedValue({});
});

describe('summarizeInvite', () => {
  it('reports an expired pending invite as expired', () => {
    expect(summarizeInvite(invite({ isExpired: true })).status).toBe('expired');
    expect(summarizeInvite(invite({ status: 'declined' })).status).toBe('declined');
    expect(summarizeInvite(null)).toBeNull();
  });
});

describe('inviteSummaries', () => {
  it('keeps the newest invite per unlinked client and skips linked ones', async () => {
    Invitation.find.mockReturnValue(
      sortable([invite({ trainerClient: 'c1', status: 'pending' }), invite({ trainerClient: 'c1', status: 'revoked' })])
    );
    const map = await inviteSummaries([{ _id: 'c1', clientUser: null }, { _id: 'c2', clientUser: 'u2' }]);
    expect(Invitation.find.mock.calls[0][0].trainerClient.$in).toEqual(['c1']);
    expect(map.get('c1').status).toBe('pending');
    expect(map.has('c2')).toBe(false);
  });
});

describe('issueTrainerInvite', () => {
  const client = { _id: 'c1', email: 'sam@example.com', clientUser: null };

  it('needs an email and an unlinked client', async () => {
    await expect(issueTrainerInvite({ ...client, email: null }, trainer)).rejects.toMatchObject({ status: 400 });
    await expect(issueTrainerInvite({ ...client, clientUser: 'u1' }, trainer)).rejects.toMatchObject({ status: 409 });
  });

  it('refuses to resend within the cooldown', async () => {
    Invitation.findOne.mockReturnValue(sortable(invite({ createdAt: new Date() })));
    await expect(issueTrainerInvite(client, trainer)).rejects.toMatchObject({ status: 429 });
    expect(Invitation.create).not.toHaveBeenCalled();
  });

  it('emails and notifies an existing user, revoking the previous invite', async () => {
    User.findOne.mockReturnValue(selectable({ _id: 'u1' }));
    const result = await issueTrainerInvite(client, trainer);

    expect(Invitation.updateMany).toHaveBeenCalledWith(
      { type: 'trainer', trainerClient: 'c1', status: 'pending' },
      { status: 'revoked' }
    );
    expect(Invitation.create).toHaveBeenCalledWith(expect.objectContaining({ type: 'trainer', recipient: 'u1' }));
    expect(sendTrainerInviteEmail).toHaveBeenCalledWith(expect.objectContaining({ hasAccount: true }));
    expect(sendTrainerInvitationNotification).toHaveBeenCalledWith('u1', trainer, 'tok');
    expect(result).toMatchObject({ emailSent: true, invite: { status: 'pending' } });
    expect(result.url).toContain('invite/tok');
  });

  it('emails a sign-up link to someone without an account and survives email failure', async () => {
    User.findOne.mockReturnValue(selectable(null));
    sendTrainerInviteEmail.mockRejectedValue(new Error('down'));
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const result = await issueTrainerInvite(client, trainer);

    expect(sendTrainerInviteEmail).toHaveBeenCalledWith(expect.objectContaining({ hasAccount: false }));
    expect(sendTrainerInvitationNotification).not.toHaveBeenCalled();
    expect(result.emailSent).toBe(false);
  });
});

describe('revokeTrainerInvite', () => {
  it('revokes pending invites and returns the latest status', async () => {
    Invitation.findOne.mockReturnValue(sortable(invite({ status: 'revoked' })));
    expect((await revokeTrainerInvite({ _id: 'c1' })).status).toBe('revoked');
    expect(Invitation.updateMany).toHaveBeenCalled();
  });
});

describe('acceptTrainerInvitation', () => {
  const doc = (over) => ({ _id: 'c1', trainer: 'trainer', clientUser: null, status: 'invited', save: jest.fn(), ...over });

  it('links the client and makes them contacts', async () => {
    const client = doc();
    TrainerClient.findById.mockResolvedValue(client);
    await acceptTrainerInvitation({ trainerClient: 'c1' }, 'u1');
    expect(client).toMatchObject({ clientUser: 'u1', status: 'active' });
    expect(client.save).toHaveBeenCalled();
    expect(User.updateOne).toHaveBeenCalledWith({ _id: 'u1' }, { $addToSet: { contacts: 'trainer' } });
    expect(User.updateOne).toHaveBeenCalledWith({ _id: 'trainer' }, { $addToSet: { contacts: 'u1' } });
  });

  it('rejects archived relationships and ones another user accepted', async () => {
    TrainerClient.findById.mockResolvedValue(doc({ status: 'archived' }));
    await expect(acceptTrainerInvitation({ trainerClient: 'c1' }, 'u1')).rejects.toMatchObject({ status: 410 });
    TrainerClient.findById.mockResolvedValue(doc({ clientUser: 'someone-else' }));
    await expect(acceptTrainerInvitation({ trainerClient: 'c1' }, 'u1')).rejects.toMatchObject({ status: 409 });
  });
});
