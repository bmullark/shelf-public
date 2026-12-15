import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { List, Task } from '@indy-kitty/shared';
import { WorkoutProgrammeView } from './WorkoutProgrammeView';

let mockUser: { _id: string; role?: string } = { _id: 'me' };
jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useSelector: (select: (s: unknown) => unknown) => select({ auth: { user: mockUser } }),
}));

const programme = (extra: Partial<List> = {}) =>
  ({ _id: 'p1', name: 'Knee – Phase 2', type: 'workout', owner: { _id: 'me', name: 'Me' }, members: [], ...extra }) as unknown as List;
const sessions = [
  { _id: 's1', title: 'Day A', description: 'Squats and lunges', metadata: { workout: { totalExercises: 5 } } },
  { _id: 's2', title: 'Day B', metadata: {} },
] as unknown as Task[];

const renderView = (list: List) => render(<MemoryRouter><WorkoutProgrammeView list={list} tasks={sessions} /></MemoryRouter>);

describe('WorkoutProgrammeView', () => {
  it('lists numbered sessions that open the session, with exercise counts', () => {
    mockUser = { _id: 'me' };
    renderView(programme());
    expect(screen.getByText('2 sessions')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Day A/ })).toHaveAttribute('href', '/workouts/day/s1');
    expect(screen.getByText('5 exercises')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Edit programme' })).not.toBeInTheDocument();
  });

  it('names the coach on an assigned copy, and offers editing to coaches who may', () => {
    mockUser = { _id: 'client' };
    renderView(programme({ owner: { _id: 'coach', name: 'Sam' }, members: ['client'], assignment: { trainerClient: 'tc' } } as Partial<List>));
    expect(screen.getByText('Programme from Sam')).toBeInTheDocument();

    mockUser = { _id: 'me', role: 'coach' };
    renderView(programme());
    expect(screen.getByRole('link', { name: 'Edit programme' })).toHaveAttribute('href', '/programmes/p1');
  });
});
