import { useState } from 'react';
import { Repeat } from 'lucide-react';
import { useGetExercisesQuery, type ExerciseDraft } from '@indy-kitty/shared';
import { NumberField } from '../../WorkoutBuilder/fields/NumberField';
import { TextField } from '../../WorkoutBuilder/fields/TextField';
import { ExercisePickerModal } from '../../WorkoutBuilder/ExercisePickerModal';
import { Button } from '../../WorkoutBuilder/Button';
import { uiStyles as ui } from '../../ui';
import { useProgrammeBuilder } from './ProgrammeBuilderProvider';
import { findExercise } from './programmeBuilderReducer';
import styles from './Builder.module.css';

const PerSetTable = ({ perSet }: { perSet: NonNullable<NonNullable<ExerciseDraft['carried']>['perSet']> }) => (
  <table className={styles.perSet}>
    <caption className={ui.muted}>Per-set prescription (from import)</caption>
    <thead>
      <tr>
        <th scope="col">Set</th>
        <th scope="col">Reps</th>
        <th scope="col">RPE</th>
        <th scope="col">Tempo</th>
      </tr>
    </thead>
    <tbody>
      {perSet.map((s, i) => (
        <tr key={i}>
          <td>{i + 1}</td>
          <td>{s.reps ?? '—'}</td>
          <td>{s.rpe ?? '—'}</td>
          <td>{s.tempo ?? '—'}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

export const ExerciseInspector = () => {
  const { state, session, dispatch } = useProgrammeBuilder();
  const { data: bank } = useGetExercisesQuery();
  const [swapping, setSwapping] = useState(false);
  const found = state.selectedExerciseId ? findExercise(session, state.selectedExerciseId) : null;

  if (!found) {
    return (
      <aside className={styles.inspector} aria-label="Exercise details">
        <h2 className={styles.paneTitle}>Exercise details</h2>
        <p className={ui.muted}>Select an exercise to set sets, reps, rest, RPE, tempo and coaching notes.</p>
      </aside>
    );
  }

  const ex = found.draft;
  const update = (patch: Partial<ExerciseDraft>) => dispatch({ type: 'updateExercise', draft: { ...ex, ...patch } });

  return (
    <aside className={styles.inspector} aria-label="Exercise details">
      <h2 className={styles.paneTitle}>{ex.exerciseName}</h2>
      <Button variant="secondary" onClick={() => setSwapping(true)}>
        <Repeat size={14} /> Swap exercise
      </Button>
      <div className={styles.fieldGrid}>
        <NumberField label="Sets" value={ex.sets} min={1} fallback={1} onChange={(sets) => update({ sets })} />
        <TextField label="Reps" value={ex.reps} onChange={(reps) => update({ reps })} placeholder="8-12" />
        <NumberField label="Rest (s)" value={ex.rest} onChange={(rest) => update({ rest })} />
        <NumberField label="RPE" value={ex.rpe} min={1} fallback={7} onChange={(rpe) => update({ rpe: Math.min(rpe, 10) })} />
      </div>
      <TextField label="Tempo" value={ex.tempo ?? ''} onChange={(tempo) => update({ tempo })} placeholder="3010" optional />
      <TextField label="Coaching notes" value={ex.notes ?? ''} onChange={(notes) => update({ notes })} multiline optional />
      {ex.carried?.perSet && ex.carried.perSet.length > 1 && <PerSetTable perSet={ex.carried.perSet} />}
      {ex.carried?.videoUrl && (
        <a className={ui.linkButton} href={ex.carried.videoUrl} target="_blank" rel="noreferrer">
          Watch demo video
        </a>
      )}

      {swapping && (
        <ExercisePickerModal
          onClose={() => setSwapping(false)}
          onSelect={(picked) => {
            const template = bank?.items.find((t) => t._id === picked._id) ?? picked;
            dispatch({ type: 'swapExercise', id: ex.id, template });
            setSwapping(false);
          }}
        />
      )}
    </aside>
  );
};
