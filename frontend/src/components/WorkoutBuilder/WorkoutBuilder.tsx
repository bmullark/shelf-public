import { useState } from 'react';
import { BackLink } from '../ui';
import { useNavigate } from 'react-router-dom';
import {
  useCreateListMutation,
  useCreateTaskMutation,
} from '@indy-kitty/shared';
import type { SectionType } from './types';
import { useWorkoutBuilder } from './useWorkoutBuilder';
import { buildWorkoutPayload } from './buildWorkoutPayload';
import { TextField } from './fields/TextField';
import { WorkoutTypeSelector } from './WorkoutTypeSelector';
import { WorkoutSection } from './WorkoutSection';
import { ExercisePickerModal } from './ExercisePickerModal';
import { ExerciseEditorModal } from './ExerciseEditorModal';
import { Button } from './Button';
import type { ExerciseDraft } from './types';
import styles from './WorkoutBuilder.module.css';

export const WorkoutBuilder = () => {
  const navigate = useNavigate();
  const builder = useWorkoutBuilder();

  const [createList] = useCreateListMutation();
  const [createTask] = useCreateTaskMutation();

  const [pickerSection, setPickerSection] = useState<SectionType | null>(null);
  const [editing, setEditing] = useState<ExerciseDraft | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const totalExercises = builder.sections.reduce((sum, s) => sum + s.exercises.length, 0);

  const handleSelectExercise = (template: { _id: string; title: string }) => {
    if (!pickerSection) return;
    const draft = builder.addExercise(pickerSection, template);
    setPickerSection(null);
    setEditing(draft);
  };

  const findExercise = (id: string): ExerciseDraft | undefined =>
    builder.sections.flatMap((s) => s.exercises).find((e) => e.id === id);

  const handleSubmit = async () => {
    setError('');
    if (!builder.name.trim()) {
      setError('Workout name is required.');
      return;
    }
    if (totalExercises === 0) {
      setError('Add at least one exercise.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = buildWorkoutPayload({
        name: builder.name,
        description: builder.description,
        workoutType: builder.workoutType,
        circuitRounds: builder.circuitRounds,
        restBetweenRounds: builder.restBetweenRounds,
        sections: builder.sections,
      });

      const listResult = await createList(payload.list).unwrap();
      const listId = listResult.list._id;

      for (const exercise of payload.exercises) {
        await createTask({ ...exercise, list: listId }).unwrap();
      }

      navigate('/workouts');
    } catch {
      setError('Failed to create workout. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <BackLink fallback="/workouts" fallbackLabel="Workouts" />
        <h1 className={styles.title}>Build Workout</h1>
      </header>

      <div className={styles.form}>
        <TextField
          label="Workout name *"
          value={builder.name}
          onChange={builder.setName}
          placeholder="e.g. Upper Body Strength"
        />
        <TextField
          label="Description"
          value={builder.description}
          onChange={builder.setDescription}
          placeholder="Add notes about this workout…"
          optional
          multiline
        />

        <div className={styles.field}>
          <span className={styles.fieldLabel}>Workout type</span>
          <WorkoutTypeSelector
            workoutType={builder.workoutType}
            onChange={builder.setWorkoutType}
            circuitRounds={builder.circuitRounds}
            onChangeRounds={builder.setCircuitRounds}
            restBetweenRounds={builder.restBetweenRounds}
            onChangeRest={builder.setRestBetweenRounds}
          />
        </div>

        {builder.sections.map((section) => (
          <WorkoutSection
            key={section.type}
            section={section}
            workoutType={builder.workoutType}
            onAddExercise={() => setPickerSection(section.type)}
            onEditExercise={(id) => {
              const found = findExercise(id);
              if (found) setEditing(found);
            }}
            onToggleSuperset={(id) => builder.toggleSuperset(section.type, id)}
            onRemoveExercise={(id) => builder.removeExercise(section.type, id)}
          />
        ))}
      </div>

      <div className={styles.footer}>
        {error && <p className={styles.error}>{error}</p>}
        <Button fullWidth disabled={isSubmitting} onClick={handleSubmit}>
          {isSubmitting ? 'Creating…' : 'Create Workout'}
        </Button>
      </div>

      {pickerSection && (
        <ExercisePickerModal
          onSelect={handleSelectExercise}
          onClose={() => setPickerSection(null)}
        />
      )}
      {editing && (
        <ExerciseEditorModal
          exercise={editing}
          workoutType={builder.workoutType}
          onSave={(updated) => {
            builder.updateExercise(updated);
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
};
