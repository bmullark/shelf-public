import React from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { ThemeProvider, useTheme } from './ThemeProvider';

// Reads a token through the context so we can assert what consumers actually see.
const PrimaryProbe = () => {
  const theme = useTheme();
  return <Text>{theme.colors.primary[600]}</Text>;
};

const SpacingProbe = () => {
  const theme = useTheme();
  return <Text>{String(theme.spacing.lg)}</Text>;
};

describe('ThemeProvider', () => {
  it('serves the default purple palette with no override', () => {
    render(
      <ThemeProvider>
        <PrimaryProbe />
      </ThemeProvider>
    );
    expect(screen.getByText('#7c3aed')).toBeTruthy();
  });

  it('serves an overridden palette to consumers (re-theming works)', () => {
    render(
      <ThemeProvider theme={{ colors: { primary: { 600: '#0369a1' } } }}>
        <PrimaryProbe />
      </ThemeProvider>
    );
    expect(screen.getByText('#0369a1')).toBeTruthy();
  });

  it('keeps untouched tokens at their defaults when partially overridden', () => {
    render(
      <ThemeProvider theme={{ colors: { primary: { 600: '#0369a1' } } }}>
        <SpacingProbe />
      </ThemeProvider>
    );
    expect(screen.getByText('16')).toBeTruthy();
  });

  it('falls back to the default theme outside any provider', () => {
    render(<PrimaryProbe />);
    expect(screen.getByText('#7c3aed')).toBeTruthy();
  });
});
