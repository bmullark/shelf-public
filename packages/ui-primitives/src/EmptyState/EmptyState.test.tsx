import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders title and message', () => {
    render(<EmptyState title="No lists yet" message="Create your first list" />);
    expect(screen.getByText('No lists yet')).toBeTruthy();
    expect(screen.getByText('Create your first list')).toBeTruthy();
  });

  it('fires the action callback', () => {
    const onPress = jest.fn();
    render(
      <EmptyState title="No lists" action={{ label: 'Add list', onPress }} />
    );
    fireEvent.press(screen.getByText('Add list'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
