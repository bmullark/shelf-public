import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeController, useTheme } from '@indy-kitty/theme';
import { Text } from 'react-native';
import { AppearanceSection } from './AppearanceSection';

const ActiveId = () => <Text testID="active">{useTheme().meta.id}</Text>;

describe('AppearanceSection', () => {
  it('lists every preset and switches the app theme on tap', () => {
    const { getByLabelText, getByTestId } = render(
      <ThemeController>
        <AppearanceSection />
        <ActiveId />
      </ThemeController>,
    );
    expect(getByTestId('active').props.children).toBe('violet');
    fireEvent.press(getByLabelText('Daylight'));
    expect(getByTestId('active').props.children).toBe('daylight');
    expect(getByLabelText('Daylight').props.accessibilityState).toEqual({ checked: true });
  });
});
