import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { SelectModal } from './SelectModal';

const options = [
  { label: 'Red', value: 'red' },
  { label: 'Green', value: 'green' },
  { label: 'Blue', value: 'blue' },
];

describe('SelectModal', () => {
  it('single-select reports one value and closes', () => {
    const onChange = jest.fn();
    const onClose = jest.fn();
    render(
      <SelectModal
        visible
        onClose={onClose}
        options={options}
        selected={['red']}
        onChange={onChange}
      />
    );
    fireEvent.press(screen.getByText('Green'));
    expect(onChange).toHaveBeenCalledWith(['green']);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('multi-select toggles membership and stays open', () => {
    const onChange = jest.fn();
    const onClose = jest.fn();
    render(
      <SelectModal
        visible
        multiple
        onClose={onClose}
        options={options}
        selected={['red']}
        onChange={onChange}
      />
    );
    fireEvent.press(screen.getByText('Green'));
    expect(onChange).toHaveBeenCalledWith(['red', 'green']);

    fireEvent.press(screen.getByText('Red'));
    expect(onChange).toHaveBeenCalledWith([]);
    expect(onClose).not.toHaveBeenCalled();
  });
});
