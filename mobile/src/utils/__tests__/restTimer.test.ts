import {
  initialRestTimerState,
  restRemainingSeconds,
  restTimerReducer,
} from '../../components/workout/timer/restTimerReducer';

describe('restTimerReducer', () => {
  const started = restTimerReducer(initialRestTimerState, { type: 'start', seconds: 60, label: 'A2', now: 1000 });

  it('starts a countdown anchored to the wall clock', () => {
    expect(started).toEqual({ status: 'running', endAt: 61_000, totalSeconds: 60, label: 'A2' });
    expect(restRemainingSeconds(started, 1000)).toBe(60);
    expect(restRemainingSeconds(started, 30_500)).toBe(31);
    expect(restRemainingSeconds(started, 90_000)).toBe(0);
  });

  it('extends without going into the past', () => {
    expect(restTimerReducer(started, { type: 'extend', seconds: 15, now: 2000 })).toMatchObject({ endAt: 76_000, totalSeconds: 75 });
    expect(restTimerReducer(started, { type: 'extend', seconds: -120, now: 2000 })).toMatchObject({ endAt: 2000 });
  });

  it('ignores extend/finish when not running, and restarts cleanly', () => {
    expect(restTimerReducer(initialRestTimerState, { type: 'extend', seconds: 15, now: 0 })).toBe(initialRestTimerState);
    expect(restTimerReducer(initialRestTimerState, { type: 'finish' })).toBe(initialRestTimerState);
    const done = restTimerReducer(started, { type: 'finish' });
    expect(done.status).toBe('done');
    expect(restRemainingSeconds(done, 0)).toBe(0);
    expect(restTimerReducer(done, { type: 'start', seconds: 30, now: 5000 })).toMatchObject({ status: 'running', endAt: 35_000 });
    expect(restTimerReducer(done, { type: 'clear' })).toEqual(initialRestTimerState);
  });
});
