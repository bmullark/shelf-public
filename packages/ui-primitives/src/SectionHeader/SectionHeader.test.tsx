import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { SectionHeader } from './SectionHeader';

describe('SectionHeader', () => {
  it('renders the title', () => {
    render(<SectionHeader title="Today" />);
    expect(screen.getByText('Today')).toBeTruthy();
  });

  it('fires the action when tapped', () => {
    const onPress = jest.fn();
    render(<SectionHeader title="Today" action={{ label: 'See all', onPress }} />);
    fireEvent.press(screen.getByText('See all'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
