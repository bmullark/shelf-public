import React from 'react';
import { Text } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { Fab } from './Fab';

describe('Fab', () => {
  it('fires onPress via its accessibility label', () => {
    const onPress = jest.fn();
    render(
      <Fab onPress={onPress} accessibilityLabel="Add task">
        <Text>+</Text>
      </Fab>
    );
    fireEvent.press(screen.getByLabelText('Add task'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
