import { render, screen } from '@testing-library/react';
import type { Task } from '@indy-kitty/shared';
import { ExerciseCard } from './ExerciseCard';

const exercise = (workout: Record<string, unknown>) =>
  ({ _id: 'e', title: 'Calf Raise', state: 'todo', metadata: { workout: { type: 'exercise', sets: 3, reps: '10', ...workout } } }) as unknown as Task;

describe('ExerciseCard rest', () => {
  it('shows rest stored as seconds, under either field', () => {
    const { unmount } = render(<ExerciseCard exercise={exercise({ rest: 90 })} />);
    expect(screen.getByText('90s')).toBeInTheDocument();
    unmount();
    render(<ExerciseCard exercise={exercise({ restSeconds: 60 })} />);
    expect(screen.getByText('60s')).toBeInTheDocument();
  });

  it('shows a written rest as written, and nothing when there is none', () => {
    const { unmount } = render(<ExerciseCard exercise={exercise({ rest: '2 min' })} />);
    expect(screen.getByText('2 min')).toBeInTheDocument();
    unmount();
    render(<ExerciseCard exercise={exercise({})} />);
    expect(screen.queryByText('Rest:')).toBeNull();
  });
});
