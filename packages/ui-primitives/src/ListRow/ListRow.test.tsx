import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { ListRow } from './ListRow';

describe('ListRow', () => {
  it('renders title and subtitle', () => {
    render(<ListRow title="Notifications" subtitle="On" />);
    expect(screen.getByText('Notifications')).toBeTruthy();
    expect(screen.getByText('On')).toBeTruthy();
  });

  it('fires onPress when pressable', () => {
    const onPress = jest.fn();
    render(<ListRow title="Settings" onPress={onPress} showChevron />);
    fireEvent.press(screen.getByText('Settings'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is not pressable without onPress', () => {
    render(<ListRow title="Static" />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
