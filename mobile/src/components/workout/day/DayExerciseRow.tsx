import React from 'react';
import type { Task } from '@indy-kitty/shared';
import { ExerciseCard } from '../../ExerciseCard';

interface DayExerciseRowProps {
  exercise: Task;
  showTempo?: boolean;
  showRest?: boolean;
  showRPE?: boolean;
  /** Absent when the programme can't be changed. */
  onSwap?: (exercise: Task) => void;
  onViewHistory: (exercise: Task) => void;
}

/**
 * One exercise on the workout-day overview: a collapsible `ExerciseCard` whose
 * expanded body carries the Swap / View-history actions. Reordering now lives in
 * the "Edit Session" builder; editing/removing happens there too.
 */
export const DayExerciseRow: React.FC<DayExerciseRowProps> = ({
  exercise,
  showTempo = false,
  showRest = false,
  showRPE = false,
  onSwap,
  onViewHistory,
}) => (
  <ExerciseCard
    exercise={exercise}
    showTempo={showTempo}
    showRest={showRest}
    showRPE={showRPE}
    onSwap={onSwap ? () => onSwap(exercise) : undefined}
    onViewHistory={() => onViewHistory(exercise)}
  />
);
