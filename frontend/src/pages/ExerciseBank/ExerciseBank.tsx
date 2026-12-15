import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { Task } from '@indy-kitty/shared';
import { Button } from '../../components/WorkoutBuilder/Button';
import { PageHeader, EmptyState, uiStyles as ui } from '../../components/ui';
import {
  useExerciseBank,
  ExerciseFilters,
  ExerciseTile,
  ExerciseDetailModal,
  CreateExerciseModal,
} from '../../components/coaching/exercise-bank';
import bankStyles from '../../components/coaching/exercise-bank/ExerciseBank.module.css';

export const ExerciseBank = () => {
  const bank = useExerciseBank();
  const [open, setOpen] = useState<Task | null>(null);
  const [creating, setCreating] = useState(false);

  return (
    <div className={ui.page}>
      <PageHeader
        eyebrow="Coaching"
        title="Exercise bank"
        subtitle="Every movement available to your programmes."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus size={16} /> New exercise
          </Button>
        }
      />

      <ExerciseFilters bank={bank} />

      {bank.isLoading && <p className={ui.muted}>Loading exercises…</p>}
      {bank.isError && <p className={ui.error}>Could not load the exercise bank.</p>}

      {!bank.isLoading && bank.results.length === 0 && (
        <EmptyState
          title="No matching exercises"
          action={<Button onClick={() => setCreating(true)}>Create “{bank.filter.query || 'new exercise'}”</Button>}
        >
          Try a different search, or add it to the bank.
        </EmptyState>
      )}

      {bank.results.length > 0 && (
        <>
          <p className={bankStyles.count}>
            Showing {bank.results.length} of {bank.total}
          </p>
          <div className={bankStyles.grid}>
            {bank.results.map((exercise) => (
              <ExerciseTile key={exercise._id} exercise={exercise} onOpen={setOpen} />
            ))}
          </div>
        </>
      )}

      {open && <ExerciseDetailModal exercise={open} onClose={() => setOpen(null)} />}
      {creating && (
        <CreateExerciseModal
          initialName={bank.filter.query}
          muscleOptions={bank.muscleOptions}
          equipmentOptions={bank.equipmentOptions}
          onClose={() => setCreating(false)}
        />
      )}
    </div>
  );
};
