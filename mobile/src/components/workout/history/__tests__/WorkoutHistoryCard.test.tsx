import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { defaultTheme } from '@indy-kitty/theme';
import type { WorkoutSession } from '@indy-kitty/shared';
import { WorkoutHistoryCard } from '../WorkoutHistoryCard';

const session = (over: Partial<WorkoutSession> = {}) =>
  ({
    _id: 's1',
    workoutDay: { title: 'Push day' },
    startTime: '2026-12-01T09:00:00Z',
    duration: 75,
    status: 'completed',
    totalExercises: 6,
    completedExercises: 6,
    overallRPE: 8,
    personalRecords: [{}, {}],
    ...over,
  }) as unknown as WorkoutSession;

describe('WorkoutHistoryCard', () => {
  it('shows the title, stats, status and PR count', () => {
    render(<WorkoutHistoryCard session={session()} onPress={jest.fn()} />);
    expect(screen.getByText('Push day')).toBeTruthy();
    expect(screen.getByText('1h 15m')).toBeTruthy();
    expect(screen.getByText('6 / 6')).toBeTruthy();
    expect(screen.getByText('🏆 2 PRs')).toBeTruthy();
    expect(screen.getByLabelText('100% of exercises done')).toBeTruthy();
  });

  it('tints completed with the accent and mutes abandoned', () => {
    render(<WorkoutHistoryCard session={session()} onPress={jest.fn()} />);
    expect(StyleSheet.flatten(screen.getByText('Completed').props.style).color).toBe(defaultTheme.roles.accentText);
    render(<WorkoutHistoryCard session={session({ status: 'abandoned' })} onPress={jest.fn()} />);
    expect(StyleSheet.flatten(screen.getByText('Abandoned').props.style).color).toBe(defaultTheme.roles.textMuted);
  });

  it('offers resume for an open session and calls onPress', () => {
    const onPress = jest.fn();
    render(<WorkoutHistoryCard session={session({ status: 'in_progress' })} onPress={onPress} />);
    expect(screen.getByText('Tap to resume where you left off.')).toBeTruthy();
    expect(StyleSheet.flatten(screen.getByText('In progress').props.style).color).toBe(defaultTheme.roles.textOnAccent);
    expect(StyleSheet.flatten(screen.getByRole('button').props.style).borderColor).toBe(defaultTheme.roles.accent);
    fireEvent.press(screen.getByRole('button'));
    expect(onPress).toHaveBeenCalled();
  });
});
