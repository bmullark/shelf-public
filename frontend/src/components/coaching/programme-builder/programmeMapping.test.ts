import type { List, Task } from '@indy-kitty/shared';
import { programmeBuilderReducer as reduce, initialBuilderState } from './programmeBuilderReducer';
import { snapshotFromServer, stateFromSnapshot, planProgrammeSave, validateProgramme } from './programmeMapping';

const list = { _id: 'L1', name: 'Knee - Phase 2', assignment: null } as unknown as List;
const day = (id: string, title: string, sortOrder: number) => ({ _id: id, title, sortOrder, createdAt: '2026-01-01' } as Task);
const exercise = (id: string, title: string, setGroup: string) =>
  ({ _id: id, title, metadata: { workout: { type: 'exercise', setGroup, sets: '3', reps: '8', rpe: '8', restSeconds: 60 } } } as unknown as Task);

const snapshot = snapshotFromServer(list, [day('d2', 'Day 2', 1), day('d1', 'Day 1', 0)], {
  d1: [exercise('e1', 'Squat', 'A'), exercise('e2', 'Hop', 'B')],
  d2: [exercise('e3', 'Row', 'A')],
});

describe('programmeMapping', () => {
  it('orders sessions by sortOrder and loads their exercises', () => {
    const state = stateFromSnapshot(snapshot, list);
    expect(state.sessions.map((s) => s.title)).toEqual(['Day 1', 'Day 2']);
    expect(state.sessions[0].sections[1].exercises.map((e) => e.exerciseName)).toEqual(['Squat', 'Hop']);
    expect(state.dirty).toBe(false);
  });

  it('plans a brand-new programme as create operations', () => {
    let state = reduce(initialBuilderState(), { type: 'setName', name: 'New' });
    state = reduce(state, { type: 'insertExercise', template: { _id: 't1', title: 'Squat' }, to: { section: 'main', index: 0 } });
    const plan = planProgrammeSave(null, state);
    expect(plan.createList).toBe(true);
    expect(plan.sessions).toHaveLength(1);
    expect(plan.sessions[0]).toMatchObject({ kind: 'create', sortOrder: 0, day: { title: 'Day 1' } });
  });

  it('diffs edited sessions, creates added ones and archives removed ones', () => {
    let state = stateFromSnapshot(snapshot, list);
    state = reduce(state, { type: 'setName', name: 'Knee - Phase 3' });
    const hop = state.sessions[0].sections[1].exercises[1];
    state = reduce(state, { type: 'removeExercise', id: hop.id });
    state = reduce(state, { type: 'removeSession', key: 'd2' });
    state = reduce(state, { type: 'addSession', title: 'Day 3' });
    state = reduce(state, { type: 'insertExercise', template: { _id: 't9', title: 'Carry' }, to: { section: 'main', index: 0 } });

    const plan = planProgrammeSave(snapshot, state);
    expect(plan.rename).toBe('Knee - Phase 3');
    expect(plan.archiveSessionIds).toEqual(['d2']);
    const [update, create] = plan.sessions;
    expect(update.kind).toBe('update');
    if (update.kind === 'update') {
      expect(update.diff.toDeleteIds).toEqual(['e2']);
      expect(update.diff.toUpdate.map((u) => u.id)).toEqual(['e1']);
    }
    expect(create).toMatchObject({ kind: 'create', sortOrder: 1 });
  });

  it('validates name, session names and empty sessions', () => {
    const empty = initialBuilderState();
    expect(validateProgramme(empty)).toMatch(/name/);
    expect(validateProgramme({ ...empty, name: 'X' })).toMatch(/no exercises/);
    expect(validateProgramme(stateFromSnapshot(snapshot, list))).toBeNull();
  });
});
