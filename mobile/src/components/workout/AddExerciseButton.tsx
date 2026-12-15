import React from 'react';
import type { ViewStyle } from 'react-native';
import { Button } from '@indy-kitty/ui-primitives';

interface AddExerciseButtonProps {
  onPress: () => void;
  style?: ViewStyle;
}

/** The one "+ Add Exercise" button used under each workout section. */
export const AddExerciseButton: React.FC<AddExerciseButtonProps> = ({ onPress, style }) => (
  <Button variant="secondary" fullWidth onPress={onPress} style={style}>
    + Add Exercise
  </Button>
);
