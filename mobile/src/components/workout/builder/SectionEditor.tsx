import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { SECTION_LABEL, type ExerciseDraft, type WorkoutSectionDraft, type WorkoutType } from '@indy-kitty/shared';
import { BuilderExerciseRow } from './BuilderExerciseRow';
import { AddExerciseButton } from '../AddExerciseButton';
import { DraggableList, type DraggableRenderProps } from '../../DraggableList';

interface SectionEditorProps {
  section: WorkoutSectionDraft;
  workoutType: WorkoutType;
  onAddExercise: () => void;
  onToggleSuperset: (exerciseId: string) => void;
  onEditExercise: (exercise: ExerciseDraft) => void;
  onRemoveExercise: (exerciseId: string) => void;
  onReorder: (exercises: ExerciseDraft[]) => void;
  onScrollLockChange?: (locked: boolean) => void;
}

/**
 * One collapsible workout section (warmup / main / cooldown) with its exercise
 * rows. Rows can be reordered by holding and dragging (long-press); the row
 * display itself is unchanged.
 */
export const SectionEditor: React.FC<SectionEditorProps> = ({
  section,
  workoutType,
  onAddExercise,
  onToggleSuperset,
  onEditExercise,
  onRemoveExercise,
  onReorder,
  onScrollLockChange,
}) => {
  const theme = useTheme();

  return (
    <View
      style={{
        marginBottom: theme.spacing.lg,
        backgroundColor: theme.roles.bg,
        borderRadius: theme.borderRadius.lg,
        padding: theme.spacing.lg,
      }}
    >
      <Text
        style={{
          fontSize: theme.typography.fontSize.lg,
          fontFamily: theme.typography.fontFamily.bold,
          color: theme.roles.text,
          marginBottom: theme.spacing.md,
        }}
      >
        {SECTION_LABEL[section.type]} ({section.exercises.length})
      </Text>

      {section.exercises.length > 0 && (
        <View style={{ marginBottom: -theme.spacing.sm }}>
          <DraggableList<ExerciseDraft>
            data={section.exercises}
            keyExtractor={(e) => e.id}
            activation="longPress"
            itemHeight={92}
            onReorder={onReorder}
            onScrollLockChange={onScrollLockChange}
            renderItem={({ item, index }: DraggableRenderProps<ExerciseDraft>) => (
              <View style={{ marginBottom: theme.spacing.sm }}>
                <BuilderExerciseRow
                  exercise={item}
                  workoutType={workoutType}
                  canLink={index > 0}
                  onToggleSuperset={() => onToggleSuperset(item.id)}
                  onEdit={() => onEditExercise(item)}
                  onRemove={() => onRemoveExercise(item.id)}
                />
              </View>
            )}
          />
        </View>
      )}

      <AddExerciseButton
        onPress={onAddExercise}
        style={{ marginTop: section.exercises.length > 0 ? theme.spacing.sm : 0 }}
      />
    </View>
  );
};
