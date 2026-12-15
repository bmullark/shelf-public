import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { defaultTheme } from '@indy-kitty/theme';
import { Badge } from './Badge';

describe('Badge', () => {
  it('renders its label', () => {
    render(<Badge label="New" />);
    expect(screen.getByText('New')).toBeTruthy();
  });

  it('renders across variants without throwing', () => {
    render(<Badge label="Done" variant="success" />);
    expect(screen.getByText('Done')).toBeTruthy();
  });

  it('soft tone tints the pill and colours the text with the role', () => {
    render(<Badge label="Done" variant="success" tone="soft" />);
    const text = screen.getByText('Done');
    expect(StyleSheet.flatten(text.props.style).color).toBe(defaultTheme.roles.success);
  });
});
