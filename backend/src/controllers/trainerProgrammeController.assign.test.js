jest.mock('../models/List', () => ({ findOne: jest.fn(), updateMany: jest.fn() }));
jest.mock('../models/Task', () => ({}));
jest.mock('../models/WorkoutSession', () => ({}));
jest.mock('../models/ExerciseLog', () => ({}));
jest.mock('./trainerClientController', () => ({ findOwnedClient: jest.fn() }));
jest.mock('../utils/programmeCopy', () => ({ cloneProgrammeForClient: jest.fn() }));
jest.mock('../utils/trainerNotifications', () => ({ sendProgrammeAssignedNotification: jest.fn() }));

const List = require('../models/List');
const { findOwnedClient } = require('./trainerClientController');
const { cloneProgrammeForClient } = require('../utils/programmeCopy');
const { sendProgrammeAssignedNotification } = require('../utils/trainerNotifications');
const { assignProgramme } = require('./trainerProgrammeController');

const trainer = { _id: 'trainer', name: 'Jim' };
const client = { _id: 'tc1', clientUser: { _id: 'clientUser' } };
const copy = { _id: 'copy1', name: 'Knee – Phase 2' };

const mockRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

beforeEach(() => {
  jest.clearAllMocks();
  findOwnedClient.mockResolvedValue(client);
  List.findOne.mockResolvedValue({ _id: 'src1' });
  List.updateMany.mockResolvedValue({});
  cloneProgrammeForClient.mockResolvedValue(copy);
});

describe('assignProgramme', () => {
  it('notifies the client about the new programme', async () => {
    sendProgrammeAssignedNotification.mockResolvedValue({});
    const res = mockRes();

    await assignProgramme({ user: trainer, body: { programmeId: 'src1' }, params: {} }, res, jest.fn());

    expect(sendProgrammeAssignedNotification).toHaveBeenCalledWith('clientUser', copy, trainer);
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('still succeeds when the notification fails', async () => {
    sendProgrammeAssignedNotification.mockRejectedValue(new Error('push down'));
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const res = mockRes();
    const next = jest.fn();

    await assignProgramme({ user: trainer, body: { programmeId: 'src1' }, params: {} }, res, next);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(next).not.toHaveBeenCalled();
  });
});
