import { useState } from 'react';
import { useCreateExerciseMutation } from '@indy-kitty/shared';
import type { Task } from '@indy-kitty/shared';
import { ModalShell } from '../../WorkoutBuilder/ModalShell';
import { Button } from '../../WorkoutBuilder/Button';
import { TextField } from '../../WorkoutBuilder/fields/TextField';
import { FilterChips, uiStyles as ui } from '../../ui';
import { MultiChipSelect } from './MultiChipSelect';
import styles from './ExerciseBank.module.css';

interface CreateExerciseModalProps {
  muscleOptions: string[];
  equipmentOptions: string[];
  initialName?: string;
  onCreated?: (exercise: Task) => void;
  onClose: () => void;
}

export const CreateExerciseModal = ({
  muscleOptions,
  equipmentOptions,
  initialName = '',
  onCreated,
  onClose,
}: CreateExerciseModalProps) => {
  const [createExercise, { isLoading }] = useCreateExerciseMutation();
  const [title, setTitle] = useState(initialName);
  const [description, setDescription] = useState('');
  const [muscleGroups, setMuscleGroups] = useState<string[]>([]);
  const [equipment, setEquipment] = useState<string | null>(null);
  const [customEquipment, setCustomEquipment] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [error, setError] = useState('');

  const videoValid = !videoUrl.trim() || /^https?:\/\//i.test(videoUrl.trim());

  const handleSave = async () => {
    setError('');
    try {
      const result = await createExercise({
        title: title.trim(),
        description: description.trim() || undefined,
        muscleGroups: muscleGroups.length ? muscleGroups : undefined,
        equipment: (customEquipment.trim() || equipment) ?? undefined,
        videoUrl: videoUrl.trim() || undefined,
      }).unwrap();
      onCreated?.(result.item);
      onClose();
    } catch {
      setError('Could not create the exercise. Please try again.');
    }
  };

  return (
    <ModalShell
      title="New exercise"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" fullWidth onClick={onClose}>
            Cancel
          </Button>
          <Button fullWidth disabled={!title.trim() || !videoValid || isLoading} onClick={handleSave}>
            {isLoading ? 'Saving…' : 'Add to bank'}
          </Button>
        </>
      }
    >
      <div className={styles.form}>
        <TextField label="Name" value={title} onChange={setTitle} placeholder="e.g. Bulgarian split squat" autoFocus />
        <TextField label="Description / cues" value={description} onChange={setDescription} optional multiline />
        <MultiChipSelect label="Muscle groups" options={muscleOptions} value={muscleGroups} onChange={setMuscleGroups} />
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Equipment</legend>
          <FilterChips
            label="Equipment"
            allLabel="None"
            options={equipmentOptions}
            value={equipment}
            onChange={(value) => {
              setEquipment(value);
              setCustomEquipment('');
            }}
          />
          <input
            className={ui.search}
            value={customEquipment}
            placeholder="…or type other equipment"
            aria-label="Other equipment"
            onChange={(e) => setCustomEquipment(e.target.value)}
          />
        </fieldset>
        <TextField
          label="Video link (YouTube or Google Drive)"
          value={videoUrl}
          onChange={setVideoUrl}
          placeholder="https://"
          optional
        />
        {!videoValid && <p className={ui.error}>Video link must start with http:// or https://</p>}
        {error && <p className={ui.error}>{error}</p>}
      </div>
    </ModalShell>
  );
};
