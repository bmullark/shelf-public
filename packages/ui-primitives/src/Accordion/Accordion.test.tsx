import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { defaultTheme } from '@indy-kitty/theme';
import { Accordion } from './Accordion';

const fontOf = (label: string) => StyleSheet.flatten(screen.getByText(label).props.style).fontFamily;

describe('Accordion', () => {
  it("sets its title in the theme's font, not the platform default", () => {
    render(<Accordion title="Groceries"><Text>Milk</Text></Accordion>);
    expect(fontOf('Groceries')).toBe(defaultTheme.typography.fontFamily.medium);
  });

  it('uses the semibold face for the card variant and lets titleStyle override it', () => {
    render(<Accordion title="Card" variant="card"><Text>x</Text></Accordion>);
    expect(fontOf('Card')).toBe(defaultTheme.typography.fontFamily.semibold);
    render(<Accordion title="Pinned" titleStyle={{ fontFamily: 'Custom' }}><Text>y</Text></Accordion>);
    expect(fontOf('Pinned')).toBe('Custom');
  });
});
