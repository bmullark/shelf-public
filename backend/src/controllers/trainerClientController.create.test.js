jest.mock('../models/TrainerClient', () => ({ exists: jest.fn(), create: jest.fn() }));
jest.mock('../models/List', () => ({}));
jest.mock('../models/Task', () => ({}));
jest.mock('../models/WorkoutSession', () => ({}));
jest.mock('../utils/trainerInviteService', () => ({ inviteSummaries: jest.fn(), issueTrainerInvite: jest.fn() }));

const TrainerClient = require('../models/TrainerClient');
const { issueTrainerInvite } = require('../utils/trainerInviteService');
const { createClient } = require('./trainerClientController');

const trainer = { _id: 'trainer', name: 'Jordan' };
const mockRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

beforeEach(() => {
  jest.clearAllMocks();
  TrainerClient.exists.mockResolvedValue(null);
  TrainerClient.create.mockImplementation(async (doc) => ({ ...doc, _id: 'c1', toObject: () => ({ ...doc, _id: 'c1' }) }));
});

describe('createClient', () => {
  it('creates an unlinked invited client and sends an invite', async () => {
    issueTrainerInvite.mockResolvedValue({ invite: { status: 'pending' }, url: 'shelf://invite/t', emailSent: true });
    const res = mockRes();

    await createClient({ user: trainer, body: { name: 'Sam', email: 'Sam@Example.com' } }, res, jest.fn());

    expect(TrainerClient.create).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'sam@example.com', clientUser: null, status: 'invited' })
    );
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json.mock.calls[0][0]).toMatchObject({
      client: { invite: { status: 'pending' } },
      inviteUrl: 'shelf://invite/t',
      emailSent: true,
    });
  });

  it('still creates the client when the invite fails, and skips it with no email', async () => {
    issueTrainerInvite.mockRejectedValue(new Error('smtp'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = mockRes();
    await createClient({ user: trainer, body: { name: 'Sam', email: 'sam@example.com' } }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json.mock.calls[0][0].client.invite).toBeNull();

    issueTrainerInvite.mockClear();
    await createClient({ user: trainer, body: { name: 'Pat' } }, mockRes(), jest.fn());
    expect(issueTrainerInvite).not.toHaveBeenCalled();
  });
});
