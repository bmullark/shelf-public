import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useTheme } from '@indy-kitty/theme';
import {
  useGetExercisesQuery,
  useCreateExerciseMutation,
  useGetListsQuery,
  type Task,
  type SectionType,
  type ExerciseDraft,
  type WorkoutBuilderState,
} from '@indy-kitty/shared';
import { FormFooter, FormHeader } from '../../form';
import { ExercisePicker, type ExerciseCreateMeta } from './ExercisePicker';
import { ExerciseEditorModal } from './ExerciseEditorModal';
import { WorkoutTypeModal } from './WorkoutTypeModal';
import { SectionEditor } from './SectionEditor';
import { WorkoutMetaFields } from './WorkoutMetaFields';
import { useWorkoutBuilder } from './useWorkoutBuilder';

interface WorkoutBuilderFormProps {
  title: string;
  submitLabel: string;
  initial?: Partial<WorkoutBuilderState>;
  /** Show the "save as individual plan / add to programme" selector (create mode). */
  showProgrammePicker?: boolean;
  /** Persists the finished builder state. Resolves when done. */
  onSubmit: (state: WorkoutBuilderState) => Promise<void>;
  onBack: () => void;
}

/**
 * The full workout-builder UI (meta fields + sections + modals), driven by
 * `useWorkoutBuilder`. Mount it with an `initial` state to edit an existing
 * workout, or with no `initial` to build a new one. Persistence is delegated to
 * `onSubmit` so create and edit flows can reuse this identical form.
 */
export const WorkoutBuilderForm: React.FC<WorkoutBuilderFormProps> = ({
  title,
  submitLabel,
  initial,
  showProgrammePicker = false,
  onSubmit,
  onBack,
}) => {
  const theme = useTheme();

  const [createExercise] = useCreateExerciseMutation();
  const { data: programmesData } = useGetListsQuery(
    { type: 'workout' },
    { skip: !showProgrammePicker }
  );
  const programmes = (programmesData?.lists ?? []).map((l) => ({ _id: l._id, name: l.name }));
  const {
    data: exerciseTemplatesData,
    isLoading: isLoadingTemplates,
    refetch: refetchExercises,
  } = useGetExercisesQuery();
  const exerciseTemplates = exerciseTemplatesData?.items || [];

  const builder = useWorkoutBuilder(initial);

  const [showPicker, setShowPicker] = useState(false);
  const [pickerSection, setPickerSection] = useState<SectionType | null>(null);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [editingExercise, setEditingExercise] = useState<ExerciseDraft | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreatingExercise, setIsCreatingExercise] = useState(false);
  const [scrollEnabled, setScrollEnabled] = useState(true);

  const openPicker = (sectionType: SectionType) => {
    setPickerSection(sectionType);
    setShowPicker(true);
  };

  const handleSelectExercise = (template: Task) => {
    if (!pickerSection) return;
    const created = builder.addExercise(pickerSection, template);
    setShowPicker(false);
    setEditingExercise(created); // jump straight into editing the new exercise's params
  };

  const handleCreateExercise = async (name: string, meta?: ExerciseCreateMeta) => {
    setIsCreatingExercise(true);
    try {
      const result = await createExercise({
        title: name,
        muscleGroups: meta?.muscleGroups,
        equipment: meta?.equipment,
      }).unwrap();
      await refetchExercises();
      handleSelectExercise(result.item);
    } catch {
      showDialog('Error', 'Failed to create exercise');
    } finally {
      setIsCreatingExercise(false);
    }
  };

  const handleSubmit = async () => {
    if (!builder.name.trim()) {
      showDialog('Error', 'Workout name is required');
      return;
    }
    if (builder.totalExercises === 0) {
      showDialog('Error', 'Add at least one exercise');
      return;
    }
    setIsSubmitting(true);
    try {
      await onSubmit(builder.getState());
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingTemplates) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: theme.roles.surface, justifyContent: 'center', alignItems: 'center' },
        ]}
      >
        <ActivityIndicator size="large" color={theme.roles.accentText} />
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            color: theme.roles.textMuted,
            marginTop: theme.spacing.md,
          }}
        >
          Loading exercises...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
      <FormHeader title={title} onBack={onBack} />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: theme.spacing.lg }}
        scrollEnabled={scrollEnabled}
      >
        <WorkoutMetaFields
          name={builder.name}
          description={builder.description}
          workoutType={builder.workoutType}
          circuitRounds={builder.circuitRounds}
          restBetweenRounds={builder.restBetweenRounds}
          onChangeName={builder.setName}
          onChangeDescription={builder.setDescription}
          onPressType={() => setShowTypeModal(true)}
          onChangeCircuitRounds={builder.setCircuitRounds}
          onChangeRestBetweenRounds={builder.setRestBetweenRounds}
          programmes={showProgrammePicker ? programmes : undefined}
          targetProgrammeListId={builder.targetProgrammeListId}
          onChangeTargetProgramme={showProgrammePicker ? builder.setTargetProgrammeListId : undefined}
        />

        {builder.sections.map((section) => (
          <SectionEditor
            key={section.type}
            section={section}
            workoutType={builder.workoutType}
            onAddExercise={() => openPicker(section.type)}
            onToggleSuperset={(id) => builder.toggleSuperset(section.type, id)}
            onEditExercise={setEditingExercise}
            onRemoveExercise={(id) => builder.removeExercise(section.type, id)}
            onReorder={(exercises) => builder.reorderExercises(section.type, exercises)}
            onScrollLockChange={(locked) => setScrollEnabled(!locked)}
          />
        ))}
      </ScrollView>

      <FormFooter label={submitLabel} onPress={handleSubmit} loading={isSubmitting} />

      <ExercisePicker
        visible={showPicker}
        exercises={exerciseTemplates}
        isCreating={isCreatingExercise}
        onSelect={handleSelectExercise}
        onCreateExercise={handleCreateExercise}
        onClose={() => setShowPicker(false)}
      />

      <WorkoutTypeModal
        visible={showTypeModal}
        value={builder.workoutType}
        onSelect={builder.setWorkoutType}
        onClose={() => setShowTypeModal(false)}
      />

      {editingExercise && (
        <ExerciseEditorModal
          exercise={editingExercise}
          workoutType={builder.workoutType}
          onSave={(updated) => {
            builder.updateExercise(updated);
            setEditingExercise(null);
          }}
          onClose={() => setEditingExercise(null)}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
