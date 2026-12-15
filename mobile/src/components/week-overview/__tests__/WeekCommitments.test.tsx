import React from 'react';
import { render, screen } from '@testing-library/react-native';
import type { Task, WeeklyPlanItem } from '@indy-kitty/shared';
import { WeekCommitments } from '../WeekCommitments';

const item = (id: string, title: string, estimatedDay: number | null, status: WeeklyPlanItem['status'] = 'planned'): WeeklyPlanItem => ({
  _id: id,
  task: { _id: `t-${id}`, title, state: 'todo' } as Task,
  estimatedDay,
  order: 0,
  status,
});

describe('WeekCommitments', () => {
  it('lists each commitment with its day', () => {
    render(<WeekCommitments items={[item('1', 'Our story page', 3), item('2', 'Apply for nulla osta', null, 'completed')]} />);
    expect(screen.getByText('Our story page')).toBeTruthy();
    expect(screen.getByText('Wed')).toBeTruthy();
    expect(screen.getByText('Apply for nulla osta')).toBeTruthy();
    expect(screen.getByText('Any day')).toBeTruthy();
  });

  it('explains an empty week', () => {
    render(<WeekCommitments items={[]} />);
    expect(screen.getByText(/Nothing committed yet/)).toBeTruthy();
  });
});
