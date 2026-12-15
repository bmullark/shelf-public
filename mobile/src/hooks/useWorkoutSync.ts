import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  useGetOrCreateExerciseLogMutation,
  useLogExerciseSetMutation,
  useUpdateWorkoutSessionMutation,
} from '@indy-kitty/shared';
import {
  getPendingCompletions,
  getPendingLogs,
  removePendingCompletion,
  removePendingLog,
} from '../utils/workoutOfflineQueue';
import { forgetActiveSession } from '../utils/workoutDraft';
import { useMarkWorkoutOnPlan } from './useMarkWorkoutOnPlan';

// One drain at a time across every mounted instance (app-level and player).
let draining = false;

/** A 4xx means the server will never accept it; drop it rather than retry forever. */
const isRejected = (err: unknown) => {
  const status = (err as { status?: unknown })?.status;
  return typeof status === 'number' && status >= 400 && status < 500;
};

/**
 * Sends sets and finished workouts that were recorded offline. Drains on mount
 * and whenever the app returns to the foreground.
 */
export function useWorkoutSync() {
  const [getOrCreateLog] = useGetOrCreateExerciseLogMutation();
  const [logSet] = useLogExerciseSetMutation();
  const [updateSession] = useUpdateWorkoutSessionMutation();
  const markOnPlan = useMarkWorkoutOnPlan();
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const deps = useRef({ getOrCreateLog, logSet, updateSession, markOnPlan });
  deps.current = { getOrCreateLog, logSet, updateSession, markOnPlan };

  const drain = useCallback(async () => {
    if (draining) return;
    const [sets, completions] = await Promise.all([getPendingLogs(), getPendingCompletions()]);
    if (sets.length === 0 && completions.length === 0) {
      setPendingCount(0);
      return;
    }

    draining = true;
    setIsSyncing(true);
    const api = deps.current;
    try {
      for (const entry of sets) {
        try {
          const { log } = await api
            .getOrCreateLog({ sessionId: entry.sessionId, exerciseId: entry.exerciseId, substitutedExerciseId: entry.substitutedExerciseId })
            .unwrap();
          await api.logSet({ logId: log._id, data: { setNumber: entry.setNumber, weight: entry.weight, reps: entry.reps, rpe: entry.rpe } }).unwrap();
          await removePendingLog(entry.id);
        } catch (err) {
          if (!isRejected(err)) break; // still offline; keep the rest queued
          await removePendingLog(entry.id);
        }
      }

      const unsent = new Set((await getPendingLogs()).map((p) => p.sessionId));
      for (const done of completions) {
        if (unsent.has(done.sessionId)) continue; // finish only once every set is in
        try {
          await api.updateSession({ sessionId: done.sessionId, data: { status: 'completed', endTime: done.endTime } }).unwrap();
          if (new Date(done.endTime).toDateString() === new Date().toDateString()) {
            await api.markOnPlan(done.workoutDayId).catch(() => {});
          }
          await removePendingCompletion(done.sessionId);
          await forgetActiveSession(done.sessionId);
        } catch (err) {
          if (!isRejected(err)) break;
          await removePendingCompletion(done.sessionId);
        }
      }
    } finally {
      const remaining = await getPendingLogs();
      setPendingCount(remaining.length);
      draining = false;
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    getPendingLogs().then((p) => setPendingCount(p.length));
    drain();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') drain();
    });
    return () => sub.remove();
  }, [drain]);

  return { pendingCount, isSyncing, drain };
}
