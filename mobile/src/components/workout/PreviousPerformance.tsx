import React from 'react';
import { lastSessionLog, type ExerciseLog, type User, type WorkoutLoggedSet } from '@indy-kitty/shared';
import { SetHistoryTable } from './SetHistoryTable';

interface PreviousPerformanceProps {
  /** recentLogs from getExerciseDetails (newest first; may include this session). */
  logs?: ExerciseLog[];
  sessionId: string;
  user: User | null;
  /** Set number being logged now — highlighted in the last-session table. */
  currentSet?: number;
  /** Sets already logged for this exercise in this session (superset flow). */
  thisSession?: WorkoutLoggedSet[];
}

/**
 * "Last session" stays on screen for every set so the same set can be compared
 * when changing weight/reps; "This session" lists the sets already done today.
 */
export const PreviousPerformance: React.FC<PreviousPerformanceProps> = ({ logs, sessionId, user, currentSet, thisSession }) => {
  const last = lastSessionLog(logs, sessionId);
  return (
    <>
      {thisSession && <SetHistoryTable title="This session" rows={thisSession} user={user} />}
      {last && <SetHistoryTable title="Last session" rows={last.sets} user={user} highlightSet={currentSet} />}
    </>
  );
};
