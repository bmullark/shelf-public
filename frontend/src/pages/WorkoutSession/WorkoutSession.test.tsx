import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { WorkoutSession } from './WorkoutSession';

const mockQuery = jest.fn();
jest.mock('@indy-kitty/shared', () => ({
  ...jest.requireActual('@indy-kitty/shared'),
  useGetWorkoutSessionBreakdownQuery: (...args: unknown[]) => mockQuery(...args),
}));

const at = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <Routes><Route path="/workouts/session/:sessionId" element={<WorkoutSession />} /></Routes>
    </MemoryRouter>
  );

describe('WorkoutSession', () => {
  it('sums up one of your sessions', () => {
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: {
        session: { _id: 's1', startTime: '2026-12-10T09:00:00.000Z', endTime: null, duration: 48, status: 'completed', overallRPE: 8, notes: 'Felt strong', mood: null, sessionName: 'Session A', programmeName: 'Foundations', programmeId: 'p' },
        totals: { volume: 4200, sets: 12, reps: 96, exercisesDone: 4, exercisesTotal: 5 },
        exercises: [],
      },
    });
    at('/workouts/session/s1');
    expect(mockQuery).toHaveBeenCalledWith('s1', { skip: false });
    expect(screen.getByRole('heading', { name: 'Session A' })).toBeInTheDocument();
    expect(screen.getByText('4/5')).toBeInTheDocument();
    expect(screen.getByText('Felt strong')).toBeInTheDocument();
  });

  it('says so when the session is not yours or gone', () => {
    mockQuery.mockReturnValue({ isLoading: false, isError: true });
    at('/workouts/session/nope');
    expect(screen.getByText('Workout not found.')).toBeInTheDocument();
  });
});
