const USER_ID = 'user-1';

jest.mock('../middleware/auth', () => ({
  authenticate: (req, res, next) => {
    req.user = { _id: 'user-1' };
    next();
  },
}));
jest.mock('../utils/taskAccess', () => ({ canReadTask: jest.fn().mockResolvedValue(true) }));
jest.mock('../models', () => {
  const chain = (result) => ({ sort: jest.fn().mockResolvedValue(result) });
  return {
    WorkoutSession: {
      findOne: jest.fn(() => chain(null)),
      create: jest.fn(async (doc) => ({ _id: 'new-session', ...doc })),
      updateMany: jest.fn().mockResolvedValue({}),
      __chain: chain,
    },
    ExerciseLog: {},
    Task: {
      findById: jest.fn().mockResolvedValue({ _id: 'day-1' }),
      find: jest.fn().mockResolvedValue([{}, {}, {}]),
    },
    List: {},
  };
});

const express = require('express');
const request = require('supertest');
const { WorkoutSession } = require('../models');
const router = require('./workouts');

const app = express().use(express.json()).use('/workouts', router);

beforeEach(() => jest.clearAllMocks());

describe('POST /workouts/sessions', () => {
  it('creates a session when none is open, counting the planned exercises', async () => {
    const res = await request(app).post('/workouts/sessions').send({ workoutDayId: 'day-1', phaseId: 'p-1' });
    expect(res.status).toBe(201);
    expect(res.body.resumed).toBe(false);
    expect(WorkoutSession.create).toHaveBeenCalledWith(expect.objectContaining({ workoutDay: 'day-1', totalExercises: 3 }));
  });

  it('resumes an in-progress session for the same day instead of creating another', async () => {
    WorkoutSession.findOne.mockReturnValueOnce(WorkoutSession.__chain({ _id: 'open-session', status: 'in_progress' }));
    const res = await request(app).post('/workouts/sessions').send({ workoutDayId: 'day-1' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ session: { _id: 'open-session', status: 'in_progress' }, resumed: true });
    expect(WorkoutSession.create).not.toHaveBeenCalled();
  });

  it('only resumes sessions inside the window and closes older ones first', async () => {
    await request(app).post('/workouts/sessions').send({ workoutDayId: 'day-1' });
    const [staleFilter, update] = WorkoutSession.updateMany.mock.calls[0];
    expect(staleFilter).toEqual(expect.objectContaining({ user: USER_ID, status: 'in_progress', startTime: { $lt: expect.any(Date) } }));
    expect(update.$set.status).toBe('abandoned');
    const openFilter = WorkoutSession.findOne.mock.calls[0][0];
    expect(openFilter.startTime.$gte).toEqual(staleFilter.startTime.$lt);
  });
});
