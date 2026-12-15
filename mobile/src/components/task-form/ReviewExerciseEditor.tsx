import React from 'react';
import { View, Text, Pressable, TextInput, Switch } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { GripVertical, Trash2 } from 'lucide-react-native';
import { DraggableList, type DraggableRenderProps } from '../DraggableList';
import { AddExerciseButton } from '../workout/AddExerciseButton';
import { TextField, useFieldBoxStyle } from '../form';
import { useTaskForm } from './TaskFormContext';
import type { ReviewExercise } from './types';

const FIELDS = [
  { label: 'Sets', key: 'sets', placeholder: '3' },
  { label: 'Reps', key: 'reps', placeholder: '12' },
  { label: 'Rest', key: 'rest', placeholder: '90s' },
  { label: 'RPE', key: 'effort', placeholder: '7' },
] as const;

/** Preview step, workout tasks: reorder and tweak the picked exercises, optionally save them as a workout. */
export const ReviewExerciseEditor: React.FC = () => {
  const theme = useTheme();
  const box = useFieldBoxStyle();
  const { reviewExercises, saveAsWorkoutName, title, patch } = useTaskForm();

  const setExercises = (fn: (prev: ReviewExercise[]) => ReviewExercise[]) => patch({ reviewExercises: fn(reviewExercises) });

  return (
    <View style={{ gap: theme.spacing.md }}>
      <DraggableList<ReviewExercise>
        data={reviewExercises}
        keyExtractor={(e) => e.id}
        onReorder={(next) => patch({ reviewExercises: next })}
        itemHeight={120}
        renderItem={({ item: ex, index, isDragging, dragHandleProps }: DraggableRenderProps<ReviewExercise>) => (
          <View style={{ ...box, marginBottom: theme.spacing.sm, borderColor: isDragging ? theme.roles.accent : box.borderColor }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.sm }}>
              <View {...dragHandleProps}>
                <GripVertical size={18} color={theme.colors.neutral[400]} />
              </View>
              <Text style={{ flex: 1, fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
                {ex.title}
              </Text>
              <Pressable onPress={() => setExercises((prev) => prev.filter((_, i) => i !== index))} hitSlop={8} accessibilityLabel={`Remove ${ex.title}`}>
                <Trash2 size={16} color={theme.colors.neutral[400]} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row', gap: theme.spacing.sm, paddingLeft: 26 }}>
              {FIELDS.map(({ label, key, placeholder }) => (
                <View key={key} style={{ flex: 1 }}>
                  <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, marginBottom: 2 }}>{label}</Text>
                  <TextInput
                    value={ex[key]}
                    onChangeText={(val) => setExercises((prev) => prev.map((e, i) => (i === index ? { ...e, [key]: val } : e)))}
                    placeholder={placeholder}
                    placeholderTextColor={theme.colors.neutral[400]}
                    keyboardType={key === 'rest' ? 'default' : 'decimal-pad'}
                    style={{
                      backgroundColor: theme.roles.bg,
                      borderWidth: theme.shape.borderWidth,
                      borderColor: theme.roles.borderStrong,
                      borderRadius: theme.borderRadius.sm,
                      padding: theme.spacing.xs,
                      fontSize: theme.typography.fontSize.sm,
                      color: theme.roles.text,
                      textAlign: 'center',
                    }}
                  />
                </View>
              ))}
            </View>
          </View>
        )}
      />

      <AddExerciseButton onPress={() => patch({ showItemsModal: true })} />

      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          Save as reusable workout
        </Text>
        <Switch
          value={saveAsWorkoutName.length > 0}
          onValueChange={(v) => patch({ saveAsWorkoutName: v ? title || 'My Workout' : '' })}
          trackColor={{ false: theme.colors.neutral[300], true: theme.roles.accent }}
          thumbColor={saveAsWorkoutName ? theme.roles.accent : theme.colors.neutral[100]}
        />
      </View>
      {saveAsWorkoutName !== '' && (
        <TextField label="Workout name" value={saveAsWorkoutName} onChangeText={(v) => patch({ saveAsWorkoutName: v })} placeholder="Workout list name" />
      )}
    </View>
  );
};
