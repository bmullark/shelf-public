import { render, screen, within } from '@testing-library/react';
import type { ExerciseLog, Task } from '@indy-kitty/shared';
import { ExerciseLogging } from './ExerciseLogging';

let mockHistory: ExerciseLog[] = [];
jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useSelector: (select: (s: unknown) => unknown) => select({ auth: { user: { _id: 'me', preferences: {} } } }),
}));
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useLogExerciseSetMutation: () => [jest.fn()],
  useUpdateExerciseLogMutation: () => [jest.fn()],
  useGetExerciseHistoryQuery: () => ({ data: { history: mockHistory } }),
}));

const set = (setNumber: number, weight: number, reps: number) => ({ setNumber, weight, reps, completed: true });
const log = (id: string, session: string, sets: ReturnType<typeof set>[]) =>
  ({ _id: id, workoutSession: session, sets, completed: false, createdAt: '2026-12-01' }) as unknown as ExerciseLog;
const exercise = { _id: 'squat', title: 'Squat', metadata: { workout: { sets: '3', reps: '5' } } } as unknown as Task;

describe('ExerciseLogging', () => {
  it('shows this session’s sets and last session’s, skipping today’s own log', () => {
    const today = log('now', 's-now', [set(1, 100, 5)]);
    mockHistory = [today, log('prev', 's-prev', [set(1, 95, 5), set(2, 95, 5), set(3, 95, 4)])];
    render(<ExerciseLogging exerciseLog={today} exercise={exercise} />);

    const thisSession = screen.getByRole('region', { name: 'This session' });
    expect(within(thisSession).getAllByRole('row')).toHaveLength(2);
    expect(within(thisSession).getByRole('button', { name: 'Edit' })).toBeInTheDocument();

    const last = screen.getByRole('region', { name: 'Last session' });
    expect(within(last).getAllByRole('row')).toHaveLength(4);
    expect(within(last).getByText('4')).toBeInTheDocument();
  });

  it('shows no last-session table on a first go', () => {
    const today = log('now', 's-now', []);
    mockHistory = [today];
    render(<ExerciseLogging exerciseLog={today} exercise={exercise} />);
    expect(screen.queryByRole('region', { name: 'Last session' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'This session' })).not.toBeInTheDocument();
  });
});
