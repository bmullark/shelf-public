import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PendingWorkoutCompletion } from '@indy-kitty/shared';

export type PendingSetLog = {
  id: string;
  sessionId: string;
  exerciseId: string;
  /** Substitute performed for this slot, so the swap survives an offline replay. */
  substitutedExerciseId?: string | null;
  setNumber: number;
  weight?: number;
  reps?: number;
  rpe?: number;
};

const QUEUE_KEY = 'workout_pending_set_logs';

export async function enqueueSetLog(entry: Omit<PendingSetLog, 'id'>): Promise<void> {
  const pending = await getPendingLogs();
  // Replace existing entry for the same exercise+set (user may have changed value)
  const filtered = pending.filter(
    (p) => !(p.exerciseId === entry.exerciseId && p.setNumber === entry.setNumber),
  );
  const id = `${entry.exerciseId}:${entry.setNumber}:${Date.now()}`;
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify([...filtered, { ...entry, id }]));
}

export async function getPendingLogs(): Promise<PendingSetLog[]> {
  try {
    const raw = await AsyncStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as PendingSetLog[]) : [];
  } catch {
    return [];
  }
}

export async function removePendingLog(id: string): Promise<void> {
  const pending = await getPendingLogs();
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(pending.filter((p) => p.id !== id)));
}

export async function clearPendingLogs(): Promise<void> {
  await AsyncStorage.removeItem(QUEUE_KEY);
}

const COMPLETIONS_KEY = 'workout_pending_completions';

/** Record a workout finished with no connection; sent after its sets have synced. */
export async function enqueueCompletion(entry: PendingWorkoutCompletion): Promise<void> {
  const pending = (await getPendingCompletions()).filter((p) => p.sessionId !== entry.sessionId);
  await AsyncStorage.setItem(COMPLETIONS_KEY, JSON.stringify([...pending, entry]));
}

export async function getPendingCompletions(): Promise<PendingWorkoutCompletion[]> {
  try {
    const raw = await AsyncStorage.getItem(COMPLETIONS_KEY);
    return raw ? (JSON.parse(raw) as PendingWorkoutCompletion[]) : [];
  } catch {
    return [];
  }
}

export async function removePendingCompletion(sessionId: string): Promise<void> {
  const pending = await getPendingCompletions();
  await AsyncStorage.setItem(COMPLETIONS_KEY, JSON.stringify(pending.filter((p) => p.sessionId !== sessionId)));
}
