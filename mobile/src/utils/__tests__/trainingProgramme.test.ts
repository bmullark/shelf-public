import type { List, Task, WorkoutSession } from '@indy-kitty/shared';
import {
  coachNameOf,
  daysAgoLabel,
  isAssignedToMe,
  isWorkoutSession,
  pickNextSession,
  pickNextUnplanned,
  pickTrainingProgramme,
  shouldShowTrainingCard,
} from '../trainingProgramme';

const ME = 'me';

const list = (over: Partial<List>): List =>
  ({ _id: 'l', name: 'L', type: 'workout', owner: ME, assignment: null, ...over }) as List;

const assigned = (id: string, assignedAt: string, status?: 'current' | 'past') =>
  list({
    _id: id,
    owner: { _id: 'coach', name: 'Jim' } as List['owner'],
    assignment: { sourceList: 's', trainerClient: 'tc', client: ME, assignedAt, status },
  });

const session = (id: string) => ({ _id: id }) as Task;
const done = (workoutDay: unknown) => ({ workoutDay }) as WorkoutSession;

describe('isAssignedToMe / coachNameOf', () => {
  it('recognises a coach copy and its coach', () => {
    const copy = assigned('a', '2026-11-01');
    expect(isAssignedToMe(copy, ME)).toBe(true);
    expect(coachNameOf(copy)).toBe('Jim');
  });

  it('is false for the trainer viewing their own copy and for ordinary lists', () => {
    expect(isAssignedToMe(assigned('a', '2026-11-01'), 'coach')).toBe(false);
    expect(isAssignedToMe(list({}), ME)).toBe(false);
    expect(coachNameOf(list({}))).toBeNull();
  });
});

describe('pickTrainingProgramme', () => {
  it('prefers the newest current coach programme', () => {
    const lists = [assigned('old', '2026-10-01'), assigned('new', '2026-11-01'), assigned('past', '2026-12-01', 'past')];
    expect(pickTrainingProgramme(lists, ME, null)?._id).toBe('new');
  });

  it('falls back to the programme of the last workout', () => {
    const lists = [list({ _id: 'mine' }), list({ _id: 'shop', type: 'shopping' })];
    expect(pickTrainingProgramme(lists, ME, 'mine')?._id).toBe('mine');
    expect(pickTrainingProgramme(lists, ME, 'shop')).toBeNull();
    expect(pickTrainingProgramme(lists, ME, null)).toBeNull();
  });
});

describe('pickNextSession', () => {
  const sessions = [session('d1'), session('d2'), session('d3')];

  it('starts at the first session with no history', () => {
    expect(pickNextSession(sessions, null)?._id).toBe('d1');
  });

  it('follows the last completed session, populated or not, wrapping round', () => {
    expect(pickNextSession(sessions, done('d1'))?._id).toBe('d2');
    expect(pickNextSession(sessions, done({ _id: 'd2' }))?._id).toBe('d3');
    expect(pickNextSession(sessions, done('d3'))?._id).toBe('d1');
  });

  it('restarts when the last session is no longer in the programme', () => {
    expect(pickNextSession(sessions, done('gone'))?._id).toBe('d1');
    expect(pickNextSession([], done('d1'))).toBeNull();
  });
});

describe('daysAgoLabel', () => {
  const now = new Date(2026, 11, 1, 9);
  it('labels relative days', () => {
    expect(daysAgoLabel(new Date(2026, 11, 1, 7), now)).toBe('today');
    expect(daysAgoLabel(new Date(2026, 10, 30, 20), now)).toBe('yesterday');
    expect(daysAgoLabel(new Date(2026, 10, 27), now)).toBe('4 days ago');
    expect(daysAgoLabel(undefined, now)).toBeNull();
  });
});

describe('pickNextUnplanned', () => {
  const sessions = [session('a'), session('b'), session('c')];

  it('starts from the next session in rotation', () => {
    expect(pickNextUnplanned(sessions, done('a'), new Set())?._id).toBe('b');
  });

  it('skips sessions already planned, wrapping round', () => {
    expect(pickNextUnplanned(sessions, done('b'), new Set(['c']))?._id).toBe('a');
  });

  it('returns null once every session is planned', () => {
    expect(pickNextUnplanned(sessions, null, new Set(['a', 'b', 'c']))).toBeNull();
    expect(pickNextUnplanned([], null, new Set())).toBeNull();
  });
});

describe('isWorkoutSession', () => {
  const lists = [list({ _id: 'w' }), list({ _id: 's', type: 'standard' })];

  it('accepts a top-level task on a workout list', () => {
    expect(isWorkoutSession({ _id: 't', list: 'w' } as Task, lists)).toBe(true);
    expect(isWorkoutSession({ _id: 't', list: { _id: 'w' } } as Task, lists)).toBe(true);
  });

  it('rejects exercises and tasks on other lists', () => {
    expect(isWorkoutSession({ _id: 't', list: 'w', parent: 'p' } as Task, lists)).toBe(false);
    expect(isWorkoutSession({ _id: 't', list: 's' } as Task, lists)).toBe(false);
    expect(isWorkoutSession({ _id: 't' } as Task, lists)).toBe(false);
  });
});

describe('shouldShowTrainingCard', () => {
  const fresh = { coachName: 'Jordan', hasTrained: false, isResuming: false, isPlannedToday: false };

  it('shows a coach-assigned programme the client has not started', () => {
    expect(shouldShowTrainingCard(fresh)).toBe(true);
  });

  it('hides once the client has trained, is mid-session or has it planned', () => {
    expect(shouldShowTrainingCard({ ...fresh, hasTrained: true })).toBe(false);
    expect(shouldShowTrainingCard({ ...fresh, isResuming: true })).toBe(false);
    expect(shouldShowTrainingCard({ ...fresh, isPlannedToday: true })).toBe(false);
  });

  it('hides self-built programmes', () => {
    expect(shouldShowTrainingCard({ ...fresh, coachName: null })).toBe(false);
  });
});
