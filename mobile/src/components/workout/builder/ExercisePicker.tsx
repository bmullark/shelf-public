import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TextInput, Pressable, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, DialogHost } from '@indy-kitty/ui-primitives';
import { collectEquipment, collectMuscleGroups, exerciseEquipment, exerciseMuscleGroups, type Task } from '@indy-kitty/shared';
import { X, Search } from 'lucide-react-native';
import { ExerciseFilterChips } from './ExerciseFilterChips';
import { NewExerciseForm } from './NewExerciseForm';

export interface ExerciseCreateMeta {
  muscleGroups?: string[];
  equipment?: string;
}

interface ExercisePickerProps {
  visible: boolean;
  exercises: Task[];
  isCreating: boolean;
  onSelect: (template: Task) => void;
  onCreateExercise: (name: string, meta?: ExerciseCreateMeta) => void;
  onClose: () => void;
}

const matches = (t: Task, q: string, equipmentFilter: string | null, muscleFilter: string | null) => {
  const equipment = exerciseEquipment(t);
  const muscles = exerciseMuscleGroups(t);
  const matchesQuery =
    !q ||
    t.title.toLowerCase().includes(q) ||
    (t.description?.toLowerCase().includes(q) ?? false) ||
    (equipment?.toLowerCase().includes(q) ?? false) ||
    muscles.some((m) => m.toLowerCase().includes(q));
  return matchesQuery && (!equipmentFilter || equipment === equipmentFilter) && (!muscleFilter || muscles.includes(muscleFilter));
};

/**
 * Searchable, equipment-filterable exercise bank picker, with "New exercise" at the top
 * for one that isn't in the bank. Shared by the builder, the workout-day editor, and the
 * active-session swap flow so the "find an exercise" experience is identical everywhere.
 */
export const ExercisePicker: React.FC<ExercisePickerProps> = ({ visible, exercises, isCreating, onSelect, onCreateExercise, onClose }) => {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [equipmentFilter, setEquipmentFilter] = useState<string | null>(null);
  const [muscleFilter, setMuscleFilter] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const equipmentOptions = useMemo(() => collectEquipment(exercises), [exercises]);
  const muscleOptions = useMemo(() => collectMuscleGroups(exercises), [exercises]);
  const filtered = useMemo(
    () => exercises.filter((t) => matches(t, query.trim().toLowerCase(), equipmentFilter, muscleFilter)),
    [exercises, query, equipmentFilter, muscleFilter]
  );

  const reset = () => {
    setQuery('');
    setEquipmentFilter(null);
    setMuscleFilter(null);
    setCreating(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const muted = { fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: theme.roles.scrim }}
        // iOS keyboard avoidance is handled by the results ScrollView's
        // `automaticallyAdjustKeyboardInsets`; adding `padding` here too would double-count.
        behavior={Platform.OS === 'android' ? 'height' : undefined}
      >
        <View style={{ flex: 1, marginTop: 100, backgroundColor: theme.roles.bg, borderTopLeftRadius: theme.borderRadius.xl, borderTopRightRadius: theme.borderRadius.xl }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.sm,
              padding: theme.spacing.lg,
              borderBottomWidth: theme.shape.borderWidth,
              borderBottomColor: theme.roles.borderStrong,
            }}
          >
            <Text style={{ flex: 1, fontSize: theme.typography.fontSize.lg, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>
              {creating ? 'New exercise' : 'Select exercise'}
            </Text>
            {!creating && (
              <Button size="small" variant="soft" onPress={() => setCreating(true)}>
                + New exercise
              </Button>
            )}
            <Pressable onPress={handleClose} hitSlop={8} accessibilityLabel="Close">
              <X size={24} color={theme.roles.text} />
            </Pressable>
          </View>

          {creating ? (
            <ScrollView contentContainerStyle={{ padding: theme.spacing.lg }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
              <NewExerciseForm
                initialName={query.trim()}
                muscleOptions={muscleOptions}
                isCreating={isCreating}
                onCreate={(name, meta) => {
                  onCreateExercise(name, meta);
                  reset();
                }}
                onCancel={() => setCreating(false)}
              />
            </ScrollView>
          ) : (
            <>
              <View style={{ paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: theme.spacing.sm,
                    paddingHorizontal: theme.spacing.md,
                    backgroundColor: theme.roles.surface,
                    borderRadius: theme.borderRadius.md,
                    borderWidth: theme.shape.borderWidth,
                    borderColor: theme.roles.borderStrong,
                  }}
                >
                  <Search size={18} color={theme.roles.textMuted} />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search by exercise, equipment, or muscle group"
                    placeholderTextColor={theme.roles.textMuted}
                    style={{ flex: 1, paddingVertical: theme.spacing.md, fontSize: theme.typography.fontSize.base, color: theme.roles.text }}
                  />
                  {query.length > 0 && (
                    <Pressable onPress={() => setQuery('')} hitSlop={8}>
                      <X size={16} color={theme.roles.textMuted} />
                    </Pressable>
                  )}
                </View>
              </View>

              <View style={{ paddingTop: theme.spacing.xs }}>
                {equipmentOptions.length > 0 && <ExerciseFilterChips label="Equipment:" options={equipmentOptions} value={equipmentFilter} onChange={setEquipmentFilter} />}
                {muscleOptions.length > 0 && <ExerciseFilterChips label="Muscle group:" options={muscleOptions} value={muscleFilter} onChange={setMuscleFilter} />}
              </View>

              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{ padding: theme.spacing.lg, paddingTop: theme.spacing.sm }}
                keyboardShouldPersistTaps="handled"
                automaticallyAdjustKeyboardInsets
              >
                {filtered.length === 0 && (
                  <View style={{ alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.lg }}>
                    <Text style={[muted, { textAlign: 'center' }]}>{exercises.length === 0 ? 'No exercises in your bank yet.' : 'No exercises match your search.'}</Text>
                    <Button size="small" onPress={() => setCreating(true)}>
                      {query.trim() ? `Create “${query.trim()}”` : 'Create an exercise'}
                    </Button>
                  </View>
                )}
                {filtered.map((template) => {
                  const meta = [...exerciseMuscleGroups(template), exerciseEquipment(template)].filter(Boolean).join(' · ');
                  return (
                    <Pressable
                      key={template._id}
                      onPress={() => {
                        onSelect(template);
                        reset();
                      }}
                      style={{ padding: theme.spacing.md, backgroundColor: theme.roles.surface, borderRadius: theme.borderRadius.md, marginBottom: theme.spacing.sm }}
                    >
                      <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>{template.title}</Text>
                      {meta.length > 0 && (
                        <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, marginTop: 2, textTransform: 'capitalize' }}>{meta}</Text>
                      )}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </>
          )}
        </View>
      </KeyboardAvoidingView>
      {/* Dialogs raised while this is open draw inside it (iOS can't show them over it otherwise). */}
      {visible && <DialogHost />}
    </Modal>
  );
};
