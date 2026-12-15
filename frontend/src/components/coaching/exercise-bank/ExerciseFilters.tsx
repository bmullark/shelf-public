import { FilterChips, uiStyles as ui } from '../../ui';
import type { ExerciseBankState } from './useExerciseBank';
import styles from './ExerciseBank.module.css';

interface ExerciseFiltersProps {
  bank: ExerciseBankState;
  compact?: boolean;
}

export const ExerciseFilters = ({ bank, compact }: ExerciseFiltersProps) => {
  const { filter, setFilter, equipmentOptions, muscleOptions } = bank;
  return (
    <div className={styles.filters}>
      <input
        className={ui.search}
        type="search"
        value={filter.query}
        placeholder="Search exercise, equipment or muscle"
        aria-label="Search exercises"
        onChange={(e) => setFilter({ ...filter, query: e.target.value })}
      />
      {!compact && muscleOptions.length > 0 && (
        <FilterChips
          label="Muscle group"
          allLabel="All muscles"
          options={muscleOptions}
          value={filter.muscle}
          onChange={(muscle) => setFilter({ ...filter, muscle })}
        />
      )}
      {equipmentOptions.length > 0 && (
        <FilterChips
          label="Equipment"
          allLabel="All equipment"
          options={equipmentOptions}
          value={filter.equipment}
          onChange={(equipment) => setFilter({ ...filter, equipment })}
        />
      )}
    </div>
  );
};
