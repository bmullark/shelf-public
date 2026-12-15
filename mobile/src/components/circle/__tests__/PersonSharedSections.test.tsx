import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { PersonWeekSection } from '../PersonWeekSection';
import { PersonListCard } from '../PersonListCard';

describe('PersonWeekSection', () => {
  it('shows each intention as "label · done of target", ticking met ones', () => {
    render(
      <PersonWeekSection
        week={{
          detail: 'titles',
          weekStart: '2026-12-07',
          intentions: [
            { _id: 'a', label: 'Gym', done: 2, target: 3, met: false },
            { _id: 'b', label: null, done: 1, target: 1, met: true },
          ],
        }}
      />
    );
    expect(screen.getByText('Gym · 2 of 3')).toBeTruthy();
    expect(screen.getByText('Goal 2 · 1 of 1 ✓')).toBeTruthy();
  });

  it('renders nothing without intentions', () => {
    const { toJSON } = render(<PersonWeekSection week={{ detail: 'progress', weekStart: '2026-12-07', intentions: [] }} />);
    expect(toJSON()).toBeNull();
  });
});

describe('PersonListCard', () => {
  it('shows the list’s progress and read-only items without cheer buttons', () => {
    render(
      <PersonListCard
        list={{
          _id: 'l1',
          name: 'Wedding',
          detail: 'titles',
          progress: { done: 1, inProgress: 0, total: 2 },
          items: [
            { task: 't1', title: 'Rings', status: 'todo' },
            { task: 't2', title: 'Venue', status: 'done' },
          ],
        }}
      />
    );
    expect(screen.getByText('Wedding')).toBeTruthy();
    expect(screen.getByText('1 of 2 done')).toBeTruthy();
    expect(screen.getByText('Venue')).toBeTruthy();
    expect(screen.queryByLabelText('Cheer Venue')).toBeNull();
  });
});
