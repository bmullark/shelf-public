import React, { useState } from 'react';
import { View, Text, ScrollView, TextInput, Pressable, Modal } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { ExerciseDraft, WorkoutType } from '@indy-kitty/shared';

interface ExerciseEditorModalProps {
  exercise: ExerciseDraft;
  workoutType: WorkoutType;
  onSave: (exercise: ExerciseDraft) => void;
  onClose: () => void;
}

/** Bottom-sheet editor for a single exercise's sets / reps / rest / RPE / notes. */
export const ExerciseEditorModal: React.FC<ExerciseEditorModalProps> = ({
  exercise,
  workoutType,
  onSave,
  onClose,
}) => {
  const theme = useTheme();
  const [sets, setSets] = useState(String(exercise.sets));
  const [reps, setReps] = useState(exercise.reps);
  const [rest, setRest] = useState(String(exercise.rest));
  const [rpe, setRpe] = useState(String(exercise.rpe));
  const [duration, setDuration] = useState(String(exercise.duration || 45));
  const [notes, setNotes] = useState(exercise.notes || '');

  const labelStyle = {
    fontSize: theme.typography.fontSize.sm,
    fontFamily: theme.typography.fontFamily.semibold,
    color: theme.roles.text,
    marginBottom: theme.spacing.xs,
  };
  const inputStyle = {
    padding: theme.spacing.md,
    backgroundColor: theme.roles.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: theme.shape.borderWidth,
    borderColor: theme.roles.borderStrong,
    fontSize: theme.typography.fontSize.base,
    color: theme.roles.text,
  };

  const handleSave = () => {
    onSave({
      ...exercise,
      sets: parseInt(sets) || 3,
      reps,
      rest: parseInt(rest) || 60,
      rpe: parseInt(rpe) || 7,
      duration: workoutType === 'circuit' ? parseInt(duration) || 45 : undefined,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={{
          flex: 1,
          backgroundColor: theme.roles.scrim,
          justifyContent: 'center',
          padding: 20,
        }}
        onPress={onClose}
      >
        <ScrollView
          style={{
            backgroundColor: theme.roles.bg,
            borderRadius: theme.borderRadius.lg,
            maxHeight: '80%',
          }}
          contentContainerStyle={{ padding: theme.spacing.lg }}
          onStartShouldSetResponder={() => true}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.lg,
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.text,
              marginBottom: theme.spacing.xs,
            }}
          >
            Edit Exercise
          </Text>
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              color: theme.roles.textMuted,
              marginBottom: theme.spacing.lg,
            }}
          >
            {exercise.exerciseName}
          </Text>

          {workoutType === 'standard' ? (
            <>
              <View style={{ marginBottom: theme.spacing.md }}>
                <Text style={labelStyle}>Sets</Text>
                <TextInput value={sets} onChangeText={setSets} keyboardType="number-pad" style={inputStyle} />
              </View>
              <View style={{ marginBottom: theme.spacing.md }}>
                <Text style={labelStyle}>Reps (e.g., 10 or 8-12)</Text>
                <TextInput value={reps} onChangeText={setReps} style={inputStyle} />
              </View>
            </>
          ) : (
            <View style={{ marginBottom: theme.spacing.md }}>
              <Text style={labelStyle}>Duration (seconds)</Text>
              <TextInput
                value={duration}
                onChangeText={setDuration}
                keyboardType="number-pad"
                style={inputStyle}
              />
            </View>
          )}

          <View style={{ marginBottom: theme.spacing.md }}>
            <Text style={labelStyle}>Rest (seconds)</Text>
            <TextInput value={rest} onChangeText={setRest} keyboardType="number-pad" style={inputStyle} />
            {exercise.isSuperset && (
              <Text
                style={{
                  fontSize: theme.typography.fontSize.xs,
                  color: theme.roles.textMuted,
                  marginTop: theme.spacing.xs,
                }}
              >
                Rest taken before the next exercise in this superset (set 0 to move straight on).
              </Text>
            )}
          </View>

          <View style={{ marginBottom: theme.spacing.md }}>
            <Text style={labelStyle}>RPE (1-10 scale)</Text>
            <TextInput value={rpe} onChangeText={setRpe} keyboardType="number-pad" style={inputStyle} />
          </View>

          <View style={{ marginBottom: theme.spacing.lg }}>
            <Text style={labelStyle}>Notes (Optional)</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Add notes..."
              placeholderTextColor={theme.roles.textMuted}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              style={[inputStyle, { minHeight: 80 }]}
            />
          </View>

          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            <Pressable
              onPress={onClose}
              style={{
                flex: 1,
                paddingVertical: theme.spacing.md,
                backgroundColor: theme.roles.surface,
                borderRadius: theme.borderRadius.md,
                alignItems: 'center',
                borderWidth: theme.shape.borderWidth,
                borderColor: theme.roles.borderStrong,
              }}
            >
              <Text
                style={{
                  fontSize: theme.typography.fontSize.base,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.text,
                }}
              >
                Cancel
              </Text>
            </Pressable>
            <Pressable
              onPress={handleSave}
              style={{
                flex: 1,
                paddingVertical: theme.spacing.md,
                backgroundColor: theme.roles.accent,
                borderRadius: theme.borderRadius.md,
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontSize: theme.typography.fontSize.base,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.textOnAccent,
                }}
              >
                Save
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </Pressable>
    </Modal>
  );
};
