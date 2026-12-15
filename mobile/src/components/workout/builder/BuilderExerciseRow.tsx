import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { ExerciseDraft, WorkoutType } from '@indy-kitty/shared';
import { Link2, Trash2, Pencil } from 'lucide-react-native';

interface BuilderExerciseRowProps {
  exercise: ExerciseDraft;
  workoutType: WorkoutType;
  /** Whether this row can be linked into a superset with the row above it. */
  canLink: boolean;
  onToggleSuperset: () => void;
  onEdit: () => void;
  onRemove: () => void;
}

/** A single exercise row inside a builder section (params + superset/edit/remove actions). */
export const BuilderExerciseRow: React.FC<BuilderExerciseRowProps> = ({
  exercise,
  workoutType,
  canLink,
  onToggleSuperset,
  onEdit,
  onRemove,
}) => {
  const theme = useTheme();

  const detailStyle = {
    fontSize: theme.typography.fontSize.xs,
    color: theme.roles.textMuted,
  };
  const actionStyle = {
    padding: theme.spacing.sm,
    backgroundColor: theme.roles.bg,
    borderRadius: theme.borderRadius.sm,
  };

  return (
    <View
      style={{
        padding: theme.spacing.md,
        backgroundColor: theme.roles.surface,
        borderRadius: theme.borderRadius.md,
        borderLeftWidth: 4,
        borderLeftColor: exercise.isSuperset ? theme.roles.accent : theme.roles.border,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
            {exercise.isSuperset && (
              <View
                style={{
                  paddingHorizontal: theme.spacing.xs,
                  paddingVertical: 2,
                  backgroundColor: theme.roles.accent,
                  borderRadius: theme.borderRadius.sm,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontFamily: theme.typography.fontFamily.bold,
                    color: theme.roles.textOnAccent,
                  }}
                >
                  SS{exercise.supersetGroup}
                </Text>
              </View>
            )}
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
                flex: 1,
              }}
            >
              {exercise.exerciseName}
            </Text>
          </View>

          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.spacing.sm,
              marginTop: theme.spacing.xs,
            }}
          >
            <Text style={detailStyle}>
              {exercise.sets} sets × {exercise.reps} reps
            </Text>
            <Text style={detailStyle}>Rest: {exercise.rest}s</Text>
            <Text style={detailStyle}>RPE: {exercise.rpe}/10</Text>
            {workoutType === 'circuit' && exercise.duration && (
              <Text style={detailStyle}>{exercise.duration}s</Text>
            )}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: theme.spacing.xs }}>
          {(exercise.isSuperset || canLink) && (
            <Pressable
              onPress={onToggleSuperset}
              style={actionStyle}
              hitSlop={4}
              accessibilityLabel={
                exercise.isSuperset ? 'Remove from superset' : 'Superset with exercise above'
              }
            >
              <Link2
                size={16}
                color={exercise.isSuperset ? theme.roles.accent : theme.roles.textMuted}
              />
            </Pressable>
          )}
          <Pressable onPress={onEdit} style={actionStyle} hitSlop={4}>
            <Pencil size={16} color={theme.roles.textMuted} />
          </Pressable>
          <Pressable onPress={onRemove} style={actionStyle} hitSlop={4}>
            <Trash2 size={16} color={theme.roles.danger} />
          </Pressable>
        </View>
      </View>
    </View>
  );
};
