import { workoutScreenView } from '../workoutScreenView';

const base = { hydrated: false, status: 'in_progress', ready: true, hasWorkoutDay: true, blockCount: 3 };

describe('workoutScreenView', () => {
  it('keeps the player mounted while a logged set refetches the session', () => {
    expect(workoutScreenView({ ...base, hydrated: true, ready: false })).toBe('player');
  });

  it('keeps the player mounted when the session finishes mid-player', () => {
    expect(workoutScreenView({ ...base, hydrated: true, status: 'completed' })).toBe('player');
  });

  it('shows loading until the first fetch settles', () => {
    expect(workoutScreenView({ ...base, ready: false })).toBe('loading');
  });

  it('shows the finished view for a closed session before hydrating', () => {
    expect(workoutScreenView({ ...base, status: 'completed' })).toBe('finished');
  });

  it('reports a missing workout day', () => {
    expect(workoutScreenView({ ...base, hasWorkoutDay: false })).toBe('noWorkoutDay');
  });

  it('reports a workout with no exercises', () => {
    expect(workoutScreenView({ ...base, blockCount: 0 })).toBe('noExercises');
  });

  it('waits for hydration once everything has loaded', () => {
    expect(workoutScreenView(base)).toBe('loading');
  });
});
