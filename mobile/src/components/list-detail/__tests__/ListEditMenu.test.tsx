import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { ListEditMenu } from '../ListEditMenu';

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0 }) }));

describe('ListEditMenu', () => {
  it('offers archive or delete, and add event only where the list can hold events', () => {
    const onArchiveOrDelete = jest.fn();
    render(<ListEditMenu visible onClose={jest.fn()} onEditList={jest.fn()} onArchiveOrDelete={onArchiveOrDelete} />);
    expect(screen.queryByText('Add event')).toBeNull();
    fireEvent.press(screen.getByText('Archive or delete'));
    expect(onArchiveOrDelete).toHaveBeenCalled();
  });

  it('hides archive or delete for a default list', () => {
    render(<ListEditMenu visible onClose={jest.fn()} onEditList={jest.fn()} onAddEvent={jest.fn()} />);
    expect(screen.getByText('Add event')).toBeTruthy();
    expect(screen.queryByText('Archive or delete')).toBeNull();
  });
});
