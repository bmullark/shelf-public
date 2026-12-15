import { useEffect, useReducer, useState } from 'react';
import {
  useGetListQuery,
  useUpdateListMutation,
  useUpdateTaskMutation,
  useArchiveTaskMutation,
} from '@indy-kitty/shared';
import { initialDraft, orderedSessions, programmeDraftReducer, programmeSaveOps, type ProgrammeDraft } from './programmeDraft';

const EMPTY: ProgrammeDraft = { name: '', description: '', order: [], removed: [] };

/** Loads a programme, holds the unsaved edits, and saves them in one go. */
export const useProgrammeEditor = (phaseId: string) => {
  const { data, isLoading, error } = useGetListQuery(phaseId);
  const [updateList] = useUpdateListMutation();
  const [updateTask] = useUpdateTaskMutation();
  const [archiveTask] = useArchiveTaskMutation();
  const [draft, dispatch] = useReducer(programmeDraftReducer, EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data || loaded) return;
    dispatch({ type: 'init', draft: initialDraft(data.list, data.tasks ?? []) });
    setLoaded(true);
  }, [data, loaded]);

  const sessions = data?.tasks ?? [];
  const ops = data ? programmeSaveOps(data.list, sessions, draft) : null;
  const dirty = Boolean(ops && (ops.listPatch || ops.sortOrders.length > 0 || ops.archiveIds.length > 0));

  const save = async () => {
    if (!ops) return;
    setSaving(true);
    try {
      await Promise.all([
        ...(ops.listPatch ? [updateList({ id: phaseId, data: ops.listPatch }).unwrap()] : []),
        ...ops.sortOrders.map(({ id, sortOrder }) => updateTask({ id, data: { sortOrder } }).unwrap()),
        ...ops.archiveIds.map((id) => archiveTask({ id }).unwrap()),
      ]);
    } finally {
      setSaving(false);
    }
  };

  return {
    list: data?.list ?? null,
    sessions: orderedSessions(draft, sessions),
    draft,
    dispatch,
    isLoading: isLoading || (Boolean(data) && !loaded),
    error,
    dirty,
    saving,
    save,
  };
};
