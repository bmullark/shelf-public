import { useMemo, useState } from 'react';
import {
  useGetExercisesQuery,
  useCreateExerciseMutation,
  collectEquipment,
  collectMuscleGroups,
  exerciseEquipment,
  exerciseMuscleGroups,
} from '@indy-kitty/shared';
import type { Task } from '@indy-kitty/shared';
import { ModalShell } from './ModalShell';
import { TextField } from './fields/TextField';
import { AddExerciseButton } from './AddExerciseButton';
import { Button } from './Button';
import styles from './ExercisePickerModal.module.css';

interface ExercisePickerModalProps {
  onSelect: (template: { _id: string; title: string }) => void;
  onClose: () => void;
}

/** Search the exercise bank, or ("+ New exercise", or a search with no match) create one and add it. */
export const ExercisePickerModal = ({ onSelect, onClose }: ExercisePickerModalProps) => {
  const { data, isLoading } = useGetExercisesQuery();
  const [createExercise, { isLoading: isCreating }] = useCreateExerciseMutation();

  const [query, setQuery] = useState('');
  const [equipmentFilter, setEquipmentFilter] = useState<string | null>(null);
  const [muscleFilter, setMuscleFilter] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const startCreate = () => {
    setNewName(query.trim());
    setShowCreate(true);
  };
  const [newMuscle, setNewMuscle] = useState('');
  const [error, setError] = useState('');

  const equipmentOptions = useMemo(() => collectEquipment(data?.items ?? []), [data]);
  const muscleOptions = useMemo(() => collectMuscleGroups(data?.items ?? []), [data]);

  const filtered = useMemo(() => {
    const templates = data?.items ?? [];
    const q = query.trim().toLowerCase();
    return templates.filter((t: Task) => {
      const equipment = exerciseEquipment(t);
      const muscles = exerciseMuscleGroups(t);
      const matchesQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (equipment?.toLowerCase().includes(q) ?? false) ||
        muscles.some((m) => m.toLowerCase().includes(q));
      const matchesEquipment = !equipmentFilter || equipment === equipmentFilter;
      const matchesMuscle = !muscleFilter || muscles.includes(muscleFilter);
      return matchesQuery && matchesEquipment && matchesMuscle;
    });
  }, [data, query, equipmentFilter, muscleFilter]);

  const handleCreate = async () => {
    const title = newName.trim();
    if (!title) return;
    setError('');
    try {
      const muscleGroups = newMuscle
        .split(',')
        .map((m) => m.trim())
        .filter(Boolean);
      const result = await createExercise({
        title,
        muscleGroups: muscleGroups.length > 0 ? muscleGroups : undefined,
      }).unwrap();
      onSelect({ _id: result.item._id, title: result.item.title });
    } catch {
      setError('Failed to create exercise. Please try again.');
    }
  };

  const createForm = (
    <div className={styles.createForm}>
      <TextField label="New exercise name" value={newName} onChange={setNewName} placeholder="e.g., Romanian Deadlift" autoFocus />
      <TextField label="Muscle groups (optional, comma-separated)" value={newMuscle} onChange={setNewMuscle} placeholder="e.g., chest, triceps" />
      {error && <p className={styles.error}>{error}</p>}
      <div className={styles.createActions}>
        <Button variant="secondary" fullWidth onClick={() => setShowCreate(false)}>
          Cancel
        </Button>
        <Button fullWidth disabled={!newName.trim() || isCreating} onClick={handleCreate}>
          {isCreating ? 'Creating…' : 'Create & Add'}
        </Button>
      </div>
    </div>
  );

  return (
    <ModalShell title={showCreate ? 'New Exercise' : 'Select Exercise'} onClose={onClose}>
      <div className={styles.wrapper}>
        {showCreate ? (
          createForm
        ) : (
          <>
            <div className={styles.searchRow}>
              <input
                className={styles.search}
                type="text"
                value={query}
                placeholder="Search by exercise, equipment, or muscle group"
                onChange={(e) => setQuery(e.target.value)}
              />
              <Button variant="secondary" onClick={startCreate}>
                + New exercise
              </Button>
            </div>

            {equipmentOptions.length > 0 && (
              <div className={styles.chips}>
                {[null, ...equipmentOptions].map((option) => (
                  <button
                    key={option ?? 'all'}
                    type="button"
                    className={`${styles.chip} ${equipmentFilter === option ? styles.chipActive : ''}`}
                    onClick={() => setEquipmentFilter(option)}
                  >
                    {option ?? 'All'}
                  </button>
                ))}
              </div>
            )}

            {muscleOptions.length > 0 && (
              <div className={styles.chips}>
                {[null, ...muscleOptions].map((option) => (
                  <button
                    key={option ?? 'all'}
                    type="button"
                    className={`${styles.chip} ${muscleFilter === option ? styles.chipActive : ''}`}
                    onClick={() => setMuscleFilter(option)}
                  >
                    {option ?? 'All'}
                  </button>
                ))}
              </div>
            )}

            {isLoading ? (
              <p className={styles.hint}>Loading exercises…</p>
            ) : (
              <div className={styles.list}>
                {filtered.length === 0 && (
                  <div className={styles.noMatch}>
                    <p className={styles.hint}>{(data?.items ?? []).length === 0 ? 'No exercises in your bank yet.' : 'No exercises match your search.'}</p>
                    <AddExerciseButton label={query.trim() ? `Create “${query.trim()}”` : 'Create an exercise'} onClick={startCreate} />
                  </div>
                )}
                {filtered.map((template: Task) => {
                  const meta = [...exerciseMuscleGroups(template), exerciseEquipment(template)].filter(Boolean).join(' · ');
                  return (
                    <button key={template._id} type="button" className={styles.item} onClick={() => onSelect({ _id: template._id, title: template.title })}>
                      <span className={styles.itemTitle}>{template.title}</span>
                      {meta && <span className={styles.itemMeta}>{meta}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </ModalShell>
  );
};
