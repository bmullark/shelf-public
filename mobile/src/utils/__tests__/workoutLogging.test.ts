import type { ExerciseLog, Task } from '@indy-kitty/shared';
import { lastSessionLog } from '@indy-kitty/shared';
import { resolveLoggedExercise, substituteIdFor } from '../workoutLogging';

const task = (over: Partial<Task>): Task =>
  ({ _id: 'x', title: 'Original', description: 'orig desc', ...over } as Task);

describe('resolveLoggedExercise', () => {
  it('returns the original exercise when there is no substitute', () => {
    const ex = task({ _id: 'a', title: 'Bench Press' });
    expect(resolveLoggedExercise(ex)).toBe(ex);
    expect(resolveLoggedExercise(ex, null)).toBe(ex);
  });

  it("uses the substitute's title and description after a swap", () => {
    const ex = task({ _id: 'a', title: 'Bench Press', description: 'flat bench' });
    const sub = task({ _id: 'b', title: 'Push-up', description: 'bodyweight' });
    const resolved = resolveLoggedExercise(ex, sub);
    expect(resolved.title).toBe('Push-up');
    expect(resolved.description).toBe('bodyweight');
  });

  it('keeps the original slot _id so set logging/dedup stay stable', () => {
    const ex = task({ _id: 'slot-1', title: 'Bench Press' });
    const sub = task({ _id: 'template-9', title: 'Push-up' });
    expect(resolveLoggedExercise(ex, sub)._id).toBe('slot-1');
  });
});

describe('substituteIdFor', () => {
  it('returns null when the slot has no substitution', () => {
    expect(substituteIdFor({}, 'slot-1')).toBeNull();
    expect(substituteIdFor({ 'other': task({ _id: 'b' }) }, 'slot-1')).toBeNull();
  });

  it("returns the substitute's _id when the slot was swapped", () => {
    const subs = { 'slot-1': task({ _id: 'template-9', title: 'Push-up' }) };
    expect(substituteIdFor(subs, 'slot-1')).toBe('template-9');
  });
});

describe('lastSessionLog', () => {
  const log = (id: string, session: string, sets = 2): ExerciseLog =>
    ({ _id: id, workoutSession: session, sets: Array.from({ length: sets }, (_, i) => ({ setNumber: i + 1 })) } as ExerciseLog);

  it('skips the in-progress session so set 2 still compares against last session', () => {
    expect(lastSessionLog([log('now', 's-now'), log('prev', 's-prev')], 's-now')?._id).toBe('prev');
  });

  it('skips empty logs from abandoned sessions', () => {
    expect(lastSessionLog([log('empty', 's-old', 0), log('prev', 's-prev')], 's-now')?._id).toBe('prev');
  });

  it('is undefined with no history', () => {
    expect(lastSessionLog(undefined, 's-now')).toBeUndefined();
    expect(lastSessionLog([log('now', 's-now')], 's-now')).toBeUndefined();
  });
});
