import React from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import { BottomSheet } from './BottomSheet';

describe('BottomSheet', () => {
  it('renders children and title when visible', () => {
    render(
      <BottomSheet visible onClose={() => {}} title="Choose">
        <Text>sheet body</Text>
      </BottomSheet>
    );
    expect(screen.getByText('Choose')).toBeTruthy();
    expect(screen.getByText('sheet body')).toBeTruthy();
  });

  it('does not render content when hidden', () => {
    render(
      <BottomSheet visible={false} onClose={() => {}}>
        <Text>sheet body</Text>
      </BottomSheet>
    );
    expect(screen.queryByText('sheet body')).toBeNull();
  });
});
