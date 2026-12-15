import { useState } from 'react';
import {
  useCreateListMutation,
  useUpdateListMutation,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useArchiveTaskMutation,
} from '@indy-kitty/shared';
import { planProgrammeSave, validateProgramme, type ProgrammeSnapshot } from './programmeMapping';
import type { ProgrammeBuilderState } from './types';

/** Executes a `planProgrammeSave` plan against the API. Resolves to the list id. */
export function useProgrammeSaver() {
  const [createList] = useCreateListMutation();
  const [updateList] = useUpdateListMutation();
  const [createTask] = useCreateTaskMutation();
  const [updateTask] = useUpdateTaskMutation();
  const [deleteTask] = useDeleteTaskMutation();
  const [archiveTask] = useArchiveTaskMutation();
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (state: ProgrammeBuilderState, snapshot: ProgrammeSnapshot | null): Promise<string | null> => {
    const invalid = validateProgramme(state);
    if (invalid) {
      setError(invalid);
      return null;
    }
    setError(null);
    setIsSaving(true);
    try {
      const plan = planProgrammeSave(snapshot, state);
      const name = state.name.trim();
      // A client copy's tasks are assigned to the client so they can plan them.
      const assignees = state.assignment?.client ? [state.assignment.client] : undefined;

      let listId = state.listId;
      if (plan.createList || !listId) {
        const created = await createList({ name, type: 'workout', settings: { workout: { kind: 'programme' } } }).unwrap();
        listId = created.list._id;
      } else if (plan.rename) {
        await updateList({ id: listId, data: { name: plan.rename } }).unwrap();
      }

      for (const op of plan.sessions) {
        const dayFields = { title: op.day.title, metadata: op.day.metadata, sortOrder: op.sortOrder };
        let dayId: string;
        if (op.kind === 'create') {
          const { task } = await createTask({ ...dayFields, state: 'todo', list: listId, assignees }).unwrap();
          dayId = task._id;
          for (const ex of op.exercises) await createTask({ ...ex, list: listId, parent: dayId, assignees }).unwrap();
        } else {
          dayId = op.taskId;
          await updateTask({ id: dayId, data: dayFields }).unwrap();
          for (const ex of op.diff.toCreate) await createTask({ ...ex, list: listId, parent: dayId, assignees }).unwrap();
          for (const u of op.diff.toUpdate) await updateTask({ id: u.id, data: u.data }).unwrap();
          for (const id of op.diff.toDeleteIds) await deleteTask(id).unwrap();
        }
      }
      for (const id of plan.archiveSessionIds) await archiveTask({ id }).unwrap();
      return listId;
    } catch {
      setError('Saving failed — some changes may not have been stored. Reload to check.');
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  return { save, isSaving, error, clearError: () => setError(null) };
}
