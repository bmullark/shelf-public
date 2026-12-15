import type { User } from '@indy-kitty/shared';
import { buildTaskPayload, exerciseInstruction, initialTaskFormState, toReviewExercise } from '../taskFormState';
import { formatTaskDate, isToday } from '../taskDates';

describe('task form payload', () => {
  const deadline = new Date(2026, 11, 3, 9);

  it('a Focus task carries its timer minutes', () => {
    const focus = { ...initialTaskFormState, title: 'Report', deadline, typeId: 'focus-type', focusMinutes: 25 };
    expect(buildTaskPayload(focus, false)).toMatchObject({ type: 'focus-type', metadata: { targetMinutes: 25 } });
    expect(buildTaskPayload({ ...focus, focusMinutes: null }, false)).not.toHaveProperty('metadata');
  });

  it('trims text and drops empty optional fields', () => {
    const payload = buildTaskPayload({ ...initialTaskFormState, title: ' Bins ', description: '  ', deadline }, false);
    expect(payload).toMatchObject({ title: 'Bins', description: undefined, list: undefined, items: undefined, deadline: String(deadline.getTime()) });
  });

  it('sends the list it opens, or null to clear it', () => {
    expect(buildTaskPayload({ ...initialTaskFormState, title: 'x', deadline, subListId: 'web' }, false)).toMatchObject({ subList: 'web' });
    expect(buildTaskPayload({ ...initialTaskFormState, title: 'x', deadline }, false)).toMatchObject({ subList: null });
  });

  it('sends assignee ids, priority and numeric effort', () => {
    const payload = buildTaskPayload(
      { ...initialTaskFormState, title: 'x', deadline, assignees: [{ _id: 'u1', name: 'Sam' } as User], priority: 2, effort: '15' },
      false,
    );
    expect(payload).toMatchObject({ assignees: ['u1'], priority: 2, effort: 15 });
  });

  it('turns edited workout rows into item instructions', () => {
    const reviewExercises = [{ id: 'e', title: 'Squat', sets: '3', reps: '10', rest: '90s', effort: '' }];
    const payload = buildTaskPayload({ ...initialTaskFormState, title: 'x', deadline, reviewExercises }, true);
    expect(payload.items).toEqual([{ id: 'e', instruction: '3 sets, × 10 reps, 90s rest' }]);
  });

  it('builds review rows from template metadata', () => {
    expect(toReviewExercise('e', { title: 'Row', metadata: { workout: { sets: 3, reps: '8', rpe: 7 } } })).toEqual({
      id: 'e', title: 'Row', sets: '3', reps: '8', rest: '', effort: '7',
    });
    expect(toReviewExercise('e', undefined).title).toBe('Unknown exercise');
    expect(exerciseInstruction({ id: 'e', title: '', sets: '', reps: '', rest: '', effort: '8' })).toBe('RPE 8');
  });
});

describe('task dates', () => {
  const now = new Date(2026, 11, 1, 15);

  it('labels today and tomorrow', () => {
    expect(isToday(new Date(2026, 11, 1, 8), now)).toBe(true);
    expect(formatTaskDate(new Date(2026, 11, 1, 8), now)).toBe('Today');
    expect(formatTaskDate(new Date(2026, 11, 2, 23), now)).toBe('Tomorrow');
  });

  it('adds the year only when it differs', () => {
    expect(formatTaskDate(new Date(2026, 11, 9), now)).not.toMatch(/2026/);
    expect(formatTaskDate(new Date(2027, 0, 9), now)).toMatch(/2027/);
  });
});
