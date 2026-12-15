import React from 'react';
import type { WorkoutType } from '@indy-kitty/shared';
import { ChipGroup, FormSection, SelectField, TextField } from '../../form';

interface WorkoutMetaFieldsProps {
  name: string;
  description: string;
  workoutType: WorkoutType;
  circuitRounds: number;
  restBetweenRounds: number;
  onChangeName: (value: string) => void;
  onChangeDescription: (value: string) => void;
  onPressType: () => void;
  onChangeCircuitRounds: (value: number) => void;
  onChangeRestBetweenRounds: (value: number) => void;
  /**
   * Existing workout programmes (Lists). When provided (create mode), a
   * "Save as" selector lets the user save this plan as a new individual plan
   * (null) or as another day of an existing programme.
   */
  programmes?: { _id: string; name: string }[];
  targetProgrammeListId?: string | null;
  onChangeTargetProgramme?: (id: string | null) => void;
}

/** Top-of-builder metadata: name, description, save-to, workout type and circuit settings. */
export const WorkoutMetaFields: React.FC<WorkoutMetaFieldsProps> = ({
  name,
  description,
  workoutType,
  circuitRounds,
  restBetweenRounds,
  onChangeName,
  onChangeDescription,
  onPressType,
  onChangeCircuitRounds,
  onChangeRestBetweenRounds,
  programmes,
  targetProgrammeListId = null,
  onChangeTargetProgramme,
}) => (
  <>
    <FormSection title="Session">
      <TextField label="Name" required value={name} onChangeText={onChangeName} placeholder="e.g. Upper body strength" />
      <TextField label="Description" value={description} onChangeText={onChangeDescription} placeholder="Notes about this workout (optional)" multiline />

      {programmes && onChangeTargetProgramme && (
        <ChipGroup
          label="Save as"
          options={[{ value: null, label: 'Standalone session' }, ...programmes.map((p) => ({ value: p._id, label: p.name }))]}
          selected={targetProgrammeListId}
          onSelect={onChangeTargetProgramme}
          hint={
            targetProgrammeListId === null
              ? 'Saved on its own as a standalone session.'
              : 'Added as another session of the selected programme.'
          }
        />
      )}

      <SelectField
        label="Workout type"
        value={workoutType === 'standard' ? 'Standard (sets & reps)' : 'Circuit (time-based)'}
        placeholder="Choose a type"
        onPress={onPressType}
      />
    </FormSection>

    {workoutType === 'circuit' && (
      <FormSection title="Circuit settings">
        <TextField
          label="Rounds"
          value={String(circuitRounds)}
          onChangeText={(text) => onChangeCircuitRounds(parseInt(text, 10) || 1)}
          keyboardType="number-pad"
        />
        <TextField
          label="Rest between rounds"
          value={String(restBetweenRounds)}
          onChangeText={(text) => onChangeRestBetweenRounds(parseInt(text, 10) || 0)}
          keyboardType="number-pad"
          suffix="seconds"
        />
      </FormSection>
    )}
  </>
);
