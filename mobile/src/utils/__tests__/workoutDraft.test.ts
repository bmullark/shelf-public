jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

import AsyncStorage from '@react-native-async-storage/async-storage';
import { RESUME_WINDOW_MS, findActiveSession, forgetActiveSession, readWorkoutDraft, rememberActiveSession, writeWorkoutDraft } from '../workoutDraft';
import { enqueueCompletion, getPendingCompletions, removePendingCompletion } from '../workoutOfflineQueue';

beforeEach(() => AsyncStorage.clear());

describe('workout draft storage', () => {
  it('round-trips a draft', async () => {
    await writeWorkoutDraft('s1', { currentBlockIndex: 2, workoutDayId: 'day' });
    expect(await readWorkoutDraft('s1')).toEqual({ currentBlockIndex: 2, workoutDayId: 'day' });
    expect(await readWorkoutDraft('other')).toBeNull();
  });

  it('reopens the open session offline only inside the resume window', async () => {
    const now = Date.now();
    await rememberActiveSession('day', 's1', now - 1000);
    expect(await findActiveSession('day', now)).toBe('s1');
    expect(await findActiveSession('day', now + RESUME_WINDOW_MS)).toBeNull();
    await forgetActiveSession('s1');
    expect(await findActiveSession('day', now)).toBeNull();
  });
});

describe('offline completions', () => {
  it('keeps one entry per session', async () => {
    await enqueueCompletion({ sessionId: 's1', workoutDayId: 'day', endTime: 'a' });
    await enqueueCompletion({ sessionId: 's1', workoutDayId: 'day', endTime: 'b' });
    expect(await getPendingCompletions()).toEqual([{ sessionId: 's1', workoutDayId: 'day', endTime: 'b' }]);
    await removePendingCompletion('s1');
    expect(await getPendingCompletions()).toEqual([]);
  });
});
