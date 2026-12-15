import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WorkoutDraft } from '@indy-kitty/shared';

/** Matches the server's resume window: older open sessions are not picked up. */
export const RESUME_WINDOW_MS = 12 * 60 * 60 * 1000;

const draftKey = (sessionId: string) => `workout_progress_${sessionId}`;
const ACTIVE_KEY = 'workout_active_sessions';

type ActiveSessions = Record<string, { sessionId: string; startedAt: number }>;

export async function readWorkoutDraft(sessionId: string): Promise<WorkoutDraft | null> {
  try {
    const raw = await AsyncStorage.getItem(draftKey(sessionId));
    return raw ? (JSON.parse(raw) as WorkoutDraft) : null;
  } catch {
    return null;
  }
}

export function writeWorkoutDraft(sessionId: string, draft: WorkoutDraft): Promise<void> {
  return AsyncStorage.setItem(draftKey(sessionId), JSON.stringify(draft)).catch(() => {});
}

export function clearWorkoutDraft(sessionId: string): Promise<void> {
  return AsyncStorage.removeItem(draftKey(sessionId)).catch(() => {});
}

async function readActive(): Promise<ActiveSessions> {
  try {
    const raw = await AsyncStorage.getItem(ACTIVE_KEY);
    return raw ? (JSON.parse(raw) as ActiveSessions) : {};
  } catch {
    return {};
  }
}

/** Remember the open session for a workout, so it can be reopened with no connection. */
export async function rememberActiveSession(workoutDayId: string, sessionId: string, startedAt = Date.now()): Promise<void> {
  const active = await readActive();
  if (active[workoutDayId]?.sessionId === sessionId) return;
  active[workoutDayId] = { sessionId, startedAt };
  await AsyncStorage.setItem(ACTIVE_KEY, JSON.stringify(active)).catch(() => {});
}

export async function findActiveSession(workoutDayId: string, now = Date.now()): Promise<string | null> {
  const entry = (await readActive())[workoutDayId];
  return entry && now - entry.startedAt < RESUME_WINDOW_MS ? entry.sessionId : null;
}

export async function forgetActiveSession(sessionId: string): Promise<void> {
  const active = await readActive();
  const next = Object.fromEntries(Object.entries(active).filter(([, v]) => v.sessionId !== sessionId));
  await AsyncStorage.setItem(ACTIVE_KEY, JSON.stringify(next)).catch(() => {});
}
