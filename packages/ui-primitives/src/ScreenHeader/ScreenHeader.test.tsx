import React from 'react';
import { Text } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { ScreenHeader } from './ScreenHeader';

describe('ScreenHeader', () => {
  it('renders the title and an optional right slot', () => {
    render(<ScreenHeader title="Lists" right={<Text>action</Text>} />);
    expect(screen.getByText('Lists')).toBeTruthy();
    expect(screen.getByText('action')).toBeTruthy();
  });

  it('shows a back control only when onBack is provided', () => {
    const onBack = jest.fn();
    render(<ScreenHeader title="Detail" onBack={onBack} />);
    fireEvent.press(screen.getByLabelText('Go back'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('omits the back control without onBack', () => {
    render(<ScreenHeader title="Detail" />);
    expect(screen.queryByLabelText('Go back')).toBeNull();
  });
});
