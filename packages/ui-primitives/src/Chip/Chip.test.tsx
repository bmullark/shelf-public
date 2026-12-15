import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { Chip } from './Chip';

describe('Chip', () => {
  it('reports presses and exposes its selected state', () => {
    const onPress = jest.fn();
    const { getByRole } = render(<Chip label="Shopping" selected onPress={onPress} />);
    const chip = getByRole('button', { name: 'Shopping' });
    expect(chip.props.accessibilityState).toEqual({ selected: true });
    fireEvent.press(chip);
    expect(onPress).toHaveBeenCalled();
  });

  it('appends a trailing count to the label', () => {
    const { getByText } = render(<Chip label="Yes" trailing={3} onPress={jest.fn()} />);
    expect(getByText('Yes 3')).toBeTruthy();
  });
});
