import type { WorkoutType } from './types';
import { NumberField } from './fields/NumberField';
import styles from './WorkoutTypeSelector.module.css';

interface WorkoutTypeSelectorProps {
  workoutType: WorkoutType;
  onChange: (type: WorkoutType) => void;
  circuitRounds: number;
  onChangeRounds: (rounds: number) => void;
  restBetweenRounds: number;
  onChangeRest: (rest: number) => void;
}

const OPTIONS: { value: WorkoutType; title: string; description: string }[] = [
  {
    value: 'standard',
    title: 'Standard (Sets & Reps)',
    description: 'Traditional workout with sets, reps, and rest periods',
  },
  {
    value: 'circuit',
    title: 'Circuit (Time-based)',
    description: 'Timed exercises performed in sequence with repeatable rounds',
  },
];

export const WorkoutTypeSelector = ({
  workoutType,
  onChange,
  circuitRounds,
  onChangeRounds,
  restBetweenRounds,
  onChangeRest,
}: WorkoutTypeSelectorProps) => (
  <div className={styles.wrapper}>
    <div className={styles.options}>
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`${styles.option} ${workoutType === option.value ? styles.selected : ''}`}
          onClick={() => onChange(option.value)}
          aria-pressed={workoutType === option.value}
        >
          <span className={styles.optionTitle}>{option.title}</span>
          <span className={styles.optionDescription}>{option.description}</span>
        </button>
      ))}
    </div>

    {workoutType === 'circuit' && (
      <div className={styles.circuitSettings}>
        <NumberField
          label="Rounds"
          value={circuitRounds}
          onChange={onChangeRounds}
          min={1}
          fallback={1}
        />
        <NumberField
          label="Rest between rounds (seconds)"
          value={restBetweenRounds}
          onChange={onChangeRest}
          min={0}
          fallback={0}
        />
      </div>
    )}
  </div>
);
