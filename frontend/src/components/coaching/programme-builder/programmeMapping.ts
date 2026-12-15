import {
  buildWorkoutPayload,
  buildWorkoutDayPayload,
  diffWorkoutTasks,
  parseWorkoutSections,
  type List,
  type Task,
  type WorkoutBuilderState,
  type WorkoutDayPayload,
  type WorkoutExercisePayload,
  type WorkoutTaskDiff,
} from '@indy-kitty/shared';
import { newSession } from './programmeBuilderReducer';
import type { ProgrammeBuilderState, SessionDraft } from './types';

/** What the server held when the builder loaded — the baseline for diffing a save. */
export interface ProgrammeSnapshot {
  listId: string;
  name: string;
  sessions: { taskId: string; title: string; exercises: Task[] }[];
}

const byPosition = (a: Task, b: Task) =>
  (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || String(a.createdAt).localeCompare(String(b.createdAt));

export function snapshotFromServer(list: List, days: Task[], exercisesByDay: Record<string, Task[]>): ProgrammeSnapshot {
  return {
    listId: list._id,
    name: list.name,
    sessions: [...days].sort(byPosition).map((day) => ({
      taskId: day._id,
      title: day.title,
      exercises: exercisesByDay[day._id] ?? [],
    })),
  };
}

export function stateFromSnapshot(snapshot: ProgrammeSnapshot, list: List): ProgrammeBuilderState {
  const sessions: SessionDraft[] = snapshot.sessions.map((s) => ({
    key: s.taskId,
    taskId: s.taskId,
    title: s.title,
    sections: parseWorkoutSections(s.exercises),
  }));
  if (sessions.length === 0) sessions.push(newSession('Day 1'));
  return {
    listId: snapshot.listId,
    name: snapshot.name,
    sessions,
    activeKey: sessions[0].key,
    selectedExerciseId: null,
    assignment: list.assignment ?? null,
    dirty: false,
  };
}

export const sessionBuilderState = (session: SessionDraft): WorkoutBuilderState => ({
  name: session.title,
  description: '',
  workoutType: 'standard',
  circuitRounds: 3,
  restBetweenRounds: 60,
  sections: session.sections,
});

export type SessionSaveOp =
  | { kind: 'create'; sortOrder: number; day: WorkoutDayPayload; exercises: WorkoutExercisePayload[] }
  | { kind: 'update'; taskId: string; sortOrder: number; day: WorkoutDayPayload; diff: WorkoutTaskDiff };

export interface ProgrammeSavePlan {
  createList: boolean;
  rename: string | null;
  sessions: SessionSaveOp[];
  archiveSessionIds: string[];
}

/** Pure: the create/update/archive operations that persist the builder state. */
export function planProgrammeSave(snapshot: ProgrammeSnapshot | null, state: ProgrammeBuilderState): ProgrammeSavePlan {
  const name = state.name.trim();
  const existing = new Map((snapshot?.sessions ?? []).map((s) => [s.taskId, s]));

  const sessions: SessionSaveOp[] = state.sessions.map((session, sortOrder) => {
    const builderState = sessionBuilderState(session);
    const day = buildWorkoutDayPayload(builderState);
    const original = session.taskId ? existing.get(session.taskId) : undefined;
    if (!original) {
      return { kind: 'create', sortOrder, day, exercises: buildWorkoutPayload(builderState).exercises };
    }
    return { kind: 'update', taskId: original.taskId, sortOrder, day, diff: diffWorkoutTasks(original.exercises, builderState) };
  });

  const kept = new Set(state.sessions.map((s) => s.taskId).filter(Boolean));
  return {
    createList: !snapshot,
    rename: snapshot && snapshot.name !== name ? name : null,
    sessions,
    archiveSessionIds: (snapshot?.sessions ?? []).map((s) => s.taskId).filter((id) => !kept.has(id)),
  };
}

/** Validation message for a save, or null when the programme can be saved. */
export function validateProgramme(state: ProgrammeBuilderState): string | null {
  if (!state.name.trim()) return 'Give the programme a name.';
  if (state.sessions.some((s) => !s.title.trim())) return 'Every session needs a name.';
  const empty = state.sessions.find((s) => s.sections.every((sec) => sec.exercises.length === 0));
  if (empty) return `“${empty.title}” has no exercises yet.`;
  return null;
}
