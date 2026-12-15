import type { SupersetProgress, Task, WorkoutSetInput } from '@indy-kitty/shared';
import type { HydratedProgress } from '../../../utils/hydrateWorkoutProgress';
import type { WorkoutBlock } from '../../../utils/workoutBlocks';

export type WorkoutPlayerState = HydratedProgress;

export type WorkoutPlayerAction =
  | { type: 'goTo'; index: number }
  | { type: 'updateRow'; block: number; row: number; patch: Partial<WorkoutSetInput> }
  | { type: 'setSuperset'; block: number; state: SupersetProgress }
  | { type: 'skip'; block: number }
  | { type: 'addExercise'; exercise: Task; rows: number; programmeBlockCount: number }
  | { type: 'setSubstitution'; exerciseId: string; exercise: Task | null };

const emptyRows = (n: number): WorkoutSetInput[] => Array.from({ length: n }, () => ({ weight: '', reps: '', rpe: '' }));

export function workoutPlayerReducer(state: WorkoutPlayerState, action: WorkoutPlayerAction): WorkoutPlayerState {
  switch (action.type) {
    case 'goTo':
      return { ...state, currentBlockIndex: Math.max(0, action.index) };
    case 'updateRow': {
      const rows = [...(state.allBlockSets[action.block] ?? [])];
      if (!rows[action.row]) return state;
      rows[action.row] = { ...rows[action.row], ...action.patch };
      return { ...state, allBlockSets: { ...state.allBlockSets, [action.block]: rows } };
    }
    case 'setSuperset':
      return { ...state, supersetState: { ...state.supersetState, [action.block]: action.state } };
    case 'skip':
      return state.skippedBlocks.includes(action.block) ? state : { ...state, skippedBlocks: [...state.skippedBlocks, action.block] };
    case 'addExercise': {
      const index = action.programmeBlockCount + state.extraExercises.length;
      return {
        ...state,
        extraExercises: [...state.extraExercises, action.exercise],
        allBlockSets: { ...state.allBlockSets, [index]: emptyRows(action.rows) },
        currentBlockIndex: index,
      };
    }
    case 'setSubstitution': {
      const substitutions = { ...state.substitutions };
      if (action.exercise) substitutions[action.exerciseId] = action.exercise;
      else delete substitutions[action.exerciseId];
      return { ...state, substitutions };
    }
    default:
      return state;
  }
}

export const allBlocksOf = (programmeBlocks: WorkoutBlock[], state: WorkoutPlayerState): WorkoutBlock[] => [
  ...programmeBlocks,
  ...state.extraExercises.map((exercise) => ({ kind: 'single' as const, exercises: [exercise] })),
];
