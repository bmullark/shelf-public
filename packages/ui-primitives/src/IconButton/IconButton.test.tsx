import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { defaultTheme } from '@indy-kitty/theme';
import { IconButton } from './IconButton';

describe('IconButton', () => {
  it('fires onPress and exposes its accessibility label', () => {
    const onPress = jest.fn();
    render(
      <IconButton onPress={onPress} accessibilityLabel="Close">
        <Text>x</Text>
      </IconButton>
    );
    fireEvent.press(screen.getByLabelText('Close'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not fire onPress when disabled', () => {
    const onPress = jest.fn();
    render(
      <IconButton onPress={onPress} accessibilityLabel="Close" disabled>
        <Text>x</Text>
      </IconButton>
    );
    fireEvent.press(screen.getByLabelText('Close'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('the accent variant fills with the theme’s action colour', () => {
    render(
      <IconButton onPress={jest.fn()} accessibilityLabel="Add" variant="accent">
        <Text>+</Text>
      </IconButton>
    );
    expect(StyleSheet.flatten(screen.getByLabelText('Add').props.style).backgroundColor).toBe(defaultTheme.roles.accent);
  });
});
