import React from 'react';
import { render, screen } from '@testing-library/react-native';
import type { ExerciseLog } from '@indy-kitty/shared';
import { PreviousPerformance } from '../PreviousPerformance';

const set = (setNumber: number, weight: number, reps: number) => ({ setNumber, weight, reps, completed: true, timestamp: '' });
const logs = [
  { _id: 'now', workoutSession: 's-now', sets: [set(1, 60, 8)] },
  { _id: 'prev', workoutSession: 's-prev', sets: [set(1, 55, 10), set(2, 55, 9), set(3, 55, 8)] },
] as unknown as ExerciseLog[];

describe('PreviousPerformance', () => {
  it('keeps showing last session on set 2, with that set highlighted, and lists this session separately', () => {
    render(<PreviousPerformance logs={logs} sessionId="s-now" user={null} currentSet={2} thisSession={[{ setNumber: 1, weight: 60, reps: 8 }]} />);
    expect(screen.getByLabelText('Last session')).toBeTruthy();
    expect(screen.getByLabelText('This session')).toBeTruthy();
    expect(screen.getAllByText('55kg')).toHaveLength(3);
    expect(screen.getByText('60kg')).toBeTruthy();
    const active = screen.getByTestId('set-history-active');
    expect(active).toHaveTextContent('255kg9–');
  });

  it('shows nothing for a first-ever attempt', () => {
    render(<PreviousPerformance logs={[logs[0]]} sessionId="s-now" user={null} />);
    expect(screen.queryByLabelText('Last session')).toBeNull();
  });
});
