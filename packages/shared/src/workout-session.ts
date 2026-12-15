import { useCreateListMutation, useCreateTaskMutation } from './api';
import {
  buildWorkoutPayload,
  buildWorkoutDayPayload,
  type WorkoutBuilderState,
} from './workout-builder';

export interface CreateWorkoutSessionResult {
  /** The programme List the session lives in (existing or newly created). */
  listId: string;
  /** The session (day) Task id whose children are the exercises. */
  sessionId: string;
  /** True when a new programme List was created (standalone session / new programme). */
  createdList: boolean;
}

/**
 * Single source of truth for persisting a built workout **session** as the
 * canonical `List(programme) → Session(day) → Exercise(children)` hierarchy.
 *
 * Both mobile create entry points (`WorkoutBuilderScreen` and the workout mode of
 * `CreateListWizardScreen`) and, in future, the web builder must go through this
 * so the hierarchy logic exists in exactly one place — a duplicated copy is what
 * let the "each exercise is its own session" bug survive an earlier fix. Callers
 * own their success/error UI; this only does the writes (and throws on failure).
 */
export function useCreateWorkoutSession() {
  const [createList] = useCreateListMutation();
  const [createTask] = useCreateTaskMutation();

  const createSession = async (
    state: WorkoutBuilderState,
    options: { sortOrder?: number } = {}
  ): Promise<CreateWorkoutSessionResult> => {
    const { list, exercises } = buildWorkoutPayload(state);
    const dayPayload = buildWorkoutDayPayload(state);

    // Save into the targeted programme List, or create a new workout List for a
    // standalone session / new programme.
    let listId = state.targetProgrammeListId ?? null;
    let createdList = false;
    if (!listId) {
      const listResult = await createList(list).unwrap();
      listId = listResult.list._id;
      createdList = true;
    }

    // The session is a top-level day Task; exercises are its children.
    const dayResult = await createTask({
      ...dayPayload,
      list: listId,
      ...(options.sortOrder !== undefined ? { sortOrder: options.sortOrder } : {}),
    }).unwrap();
    const sessionId = dayResult.task._id;

    for (const exercise of exercises) {
      await createTask({ ...exercise, list: listId, parent: sessionId }).unwrap();
    }

    return { listId, sessionId, createdList };
  };

  return { createSession };
}
