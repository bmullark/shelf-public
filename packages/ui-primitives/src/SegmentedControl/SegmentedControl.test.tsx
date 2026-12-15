import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { SegmentedControl } from './SegmentedControl';

const options = [
  { label: 'Day', value: 'day' },
  { label: 'Week', value: 'week' },
] as const;

describe('SegmentedControl', () => {
  it('renders all options', () => {
    render(
      <SegmentedControl options={[...options]} value="day" onChange={() => {}} />
    );
    expect(screen.getByText('Day')).toBeTruthy();
    expect(screen.getByText('Week')).toBeTruthy();
  });

  it('reports the chosen value', () => {
    const onChange = jest.fn();
    render(
      <SegmentedControl options={[...options]} value="day" onChange={onChange} />
    );
    fireEvent.press(screen.getByText('Week'));
    expect(onChange).toHaveBeenCalledWith('week');
  });
});
