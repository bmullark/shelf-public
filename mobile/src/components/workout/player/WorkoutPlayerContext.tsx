import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Task } from '@indy-kitty/shared';
import { useWorkoutSync } from '../../../hooks/useWorkoutSync';
import { useWorkoutCompletion, type FinishMode } from '../../../hooks/useWorkoutCompletion';
import { writeWorkoutDraft } from '../../../utils/workoutDraft';
import type { HydratedProgress } from '../../../utils/hydrateWorkoutProgress';
import type { WorkoutBlock } from '../../../utils/workoutBlocks';
import { allBlocksOf, workoutPlayerReducer, type WorkoutPlayerAction, type WorkoutPlayerState } from './workoutPlayerReducer';

interface WorkoutPlayerValue {
  sessionId: string;
  workoutDayId: string;
  state: WorkoutPlayerState;
  dispatch: React.Dispatch<WorkoutPlayerAction>;
  blocks: WorkoutBlock[];
  programmeBlockCount: number;
  currentBlock: WorkoutBlock;
  isLastBlock: boolean;
  /** Next block, or finish the workout from the last one. */
  advance: () => void;
  goBack: () => void;
  finished: FinishMode | null;
  abandonWorkout: () => void;
  drain: () => Promise<unknown>;
  pendingCount: number;
  isSyncing: boolean;
}

const WorkoutPlayerContext = createContext<WorkoutPlayerValue | null>(null);

interface ProviderProps {
  sessionId: string;
  workoutDayId: string;
  programmeExercises: Task[];
  programmeBlocks: WorkoutBlock[];
  initial: HydratedProgress;
  onAbandoned: () => void;
  children: React.ReactNode;
}

/** Player state for one session, saved on-device after every change. */
export const WorkoutPlayerProvider: React.FC<ProviderProps> = ({
  sessionId,
  workoutDayId,
  programmeExercises,
  programmeBlocks,
  initial,
  onAbandoned,
  children,
}) => {
  const [state, dispatch] = useReducer(workoutPlayerReducer, initial);
  const [finished, setFinished] = useState<FinishMode | null>(null);
  const finishedRef = useRef(false);
  const { pendingCount, isSyncing, drain } = useWorkoutSync();
  const { completeWorkout, abandonWorkout } = useWorkoutCompletion({
    sessionId,
    workoutDayId,
    drain,
    onCompleted: (mode) => {
      finishedRef.current = true;
      setFinished(mode);
    },
    onAbandoned: () => {
      finishedRef.current = true;
      onAbandoned();
    },
  });

  useEffect(() => {
    if (finishedRef.current) return;
    writeWorkoutDraft(sessionId, { ...state, workoutDayId, exercises: programmeExercises });
  }, [state, sessionId, workoutDayId, programmeExercises]);

  const blocks = useMemo(() => allBlocksOf(programmeBlocks, state), [programmeBlocks, state]);
  const index = Math.min(state.currentBlockIndex, blocks.length - 1);
  const isLastBlock = index === blocks.length - 1;

  const advance = useCallback(() => {
    if (isLastBlock) completeWorkout();
    else dispatch({ type: 'goTo', index: index + 1 });
  }, [isLastBlock, index, completeWorkout]);
  const goBack = useCallback(() => dispatch({ type: 'goTo', index: index - 1 }), [index]);

  const value: WorkoutPlayerValue = {
    sessionId,
    workoutDayId,
    state: index === state.currentBlockIndex ? state : { ...state, currentBlockIndex: index },
    dispatch,
    blocks,
    programmeBlockCount: programmeBlocks.length,
    currentBlock: blocks[index],
    isLastBlock,
    advance,
    goBack,
    finished,
    abandonWorkout,
    drain,
    pendingCount,
    isSyncing,
  };

  return <WorkoutPlayerContext.Provider value={value}>{children}</WorkoutPlayerContext.Provider>;
};

export const useWorkoutPlayer = () => {
  const ctx = useContext(WorkoutPlayerContext);
  if (!ctx) throw new Error('useWorkoutPlayer must be used inside WorkoutPlayerProvider');
  return ctx;
};
