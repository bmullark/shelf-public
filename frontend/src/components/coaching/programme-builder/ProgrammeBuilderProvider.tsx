import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { programmeBuilderReducer, initialBuilderState, activeSession } from './programmeBuilderReducer';
import { stateFromSnapshot } from './programmeMapping';
import { useProgrammeLoader } from './useProgrammeLoader';
import { useProgrammeSaver } from './useProgrammeSaver';
import type { ProgrammeBuilderAction, ProgrammeBuilderState, SessionDraft } from './types';

interface ProgrammeBuilderContextValue {
  state: ProgrammeBuilderState;
  dispatch: React.Dispatch<ProgrammeBuilderAction>;
  session: SessionDraft;
  isLoading: boolean;
  loadError: string | null;
  save: () => Promise<void>;
  isSaving: boolean;
  saveError: string | null;
}

const ProgrammeBuilderContext = createContext<ProgrammeBuilderContextValue | null>(null);

export const ProgrammeBuilderProvider = ({ listId, children }: { listId: string | null; children: ReactNode }) => {
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(programmeBuilderReducer, undefined, initialBuilderState);
  const loader = useProgrammeLoader(listId);
  const saver = useProgrammeSaver();
  const { snapshot, list } = loader;

  // A background refetch must never clobber unsaved edits.
  const dirtyRef = useRef(state.dirty);
  dirtyRef.current = state.dirty;
  useEffect(() => {
    if (snapshot && list && !dirtyRef.current) dispatch({ type: 'load', state: stateFromSnapshot(snapshot, list) });
  }, [snapshot, list]);

  const value = useMemo<ProgrammeBuilderContextValue>(
    () => ({
      state,
      dispatch,
      session: activeSession(state),
      isLoading: loader.isLoading,
      loadError: loader.error,
      isSaving: saver.isSaving,
      saveError: saver.error,
      save: async () => {
        const savedId = await saver.save(state, snapshot);
        if (!savedId) return;
        dispatch({ type: 'markSaved', listId: savedId });
        if (savedId !== listId) navigate(`/programmes/${savedId}`, { replace: true });
        else await loader.reload();
      },
    }),
    [state, snapshot, listId, loader, saver, navigate]
  );

  return <ProgrammeBuilderContext.Provider value={value}>{children}</ProgrammeBuilderContext.Provider>;
};

export function useProgrammeBuilder(): ProgrammeBuilderContextValue {
  const ctx = useContext(ProgrammeBuilderContext);
  if (!ctx) throw new Error('useProgrammeBuilder must be used inside ProgrammeBuilderProvider');
  return ctx;
}
