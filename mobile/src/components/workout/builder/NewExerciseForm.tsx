import React, { useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button } from '@indy-kitty/ui-primitives';
import { FormField } from '../../form/FormField';
import { TextField } from '../../form/TextField';
import { MuscleGroupSelect } from './MuscleGroupSelect';
import type { ExerciseCreateMeta } from './ExercisePicker';

interface NewExerciseFormProps {
  /** Pre-filled from what was searched for. */
  initialName: string;
  muscleOptions: string[];
  isCreating: boolean;
  onCreate: (name: string, meta?: ExerciseCreateMeta) => void;
  onCancel: () => void;
}

/** Name and muscle groups for an exercise that isn't in the bank yet; it's added once created. */
export const NewExerciseForm: React.FC<NewExerciseFormProps> = ({ initialName, muscleOptions, isCreating, onCreate, onCancel }) => {
  const theme = useTheme();
  const [name, setName] = useState(initialName);
  const [muscleGroups, setMuscleGroups] = useState<string[]>([]);

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <TextField label="Exercise name" required value={name} onChangeText={setName} placeholder="e.g. Romanian deadlift" autoFocus />
      <FormField label="Muscle groups" hint="Optional">
        <MuscleGroupSelect options={muscleOptions} value={muscleGroups} onChange={setMuscleGroups} />
      </FormField>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Button variant="secondary" onPress={onCancel} fullWidth>
            Cancel
          </Button>
        </View>
        <View style={{ flex: 1 }}>
          <Button
            onPress={() => onCreate(name.trim(), { muscleGroups: muscleGroups.length > 0 ? muscleGroups : undefined })}
            disabled={!name.trim()}
            loading={isCreating}
            fullWidth
          >
            Create & add
          </Button>
        </View>
      </View>
    </View>
  );
};
