import { programmeBuilderReducer as reduce, initialBuilderState, activeSession } from './programmeBuilderReducer';
import { toggleLinkWithNext, normaliseSupersets } from './supersets';
import type { ProgrammeBuilderState } from './types';
import type { ExerciseDraft } from '@indy-kitty/shared';

const tpl = (title: string, workout: Record<string, unknown> = {}) => ({ _id: `t-${title}`, title, metadata: { workout } });

const main = (state: ProgrammeBuilderState) => activeSession(state).sections.find((s) => s.type === 'main')!.exercises;
const names = (state: ProgrammeBuilderState) => main(state).map((e) => e.exerciseName);

function withMain(...titles: string[]): ProgrammeBuilderState {
  return titles.reduce(
    (state, title, i) => reduce(state, { type: 'insertExercise', template: tpl(title), to: { section: 'main', index: i } }),
    initialBuilderState()
  );
}

describe('programmeBuilderReducer', () => {
  it('inserts a bank exercise at the drop index, selects it and carries its video', () => {
    let state = withMain('Squat', 'Row');
    state = reduce(state, {
      type: 'insertExercise',
      template: tpl('Bench', { videoUrl: 'https://yt/x', equipment: 'barbell' }),
      to: { section: 'main', index: 1 },
    });
    expect(names(state)).toEqual(['Squat', 'Bench', 'Row']);
    const bench = main(state)[1];
    expect(state.selectedExerciseId).toBe(bench.id);
    expect(bench.carried).toEqual({ videoUrl: 'https://yt/x', equipment: 'barbell' });
    expect(state.dirty).toBe(true);
  });

  it('gives warm-up exercises lighter defaults', () => {
    const state = reduce(initialBuilderState(), {
      type: 'insertExercise',
      template: tpl('Hip circles'),
      to: { section: 'warmup', index: 0 },
    });
    expect(activeSession(state).sections[0].exercises[0]).toMatchObject({ sets: 1, rest: 30 });
  });

  it('moves an exercise within and across sections', () => {
    let state = withMain('A', 'B', 'C');
    const c = main(state)[2].id;
    state = reduce(state, { type: 'moveExercise', id: c, to: { section: 'main', index: 0 } });
    expect(names(state)).toEqual(['C', 'A', 'B']);
    state = reduce(state, { type: 'moveExercise', id: c, to: { section: 'cooldown', index: 0 } });
    expect(names(state)).toEqual(['A', 'B']);
    expect(activeSession(state).sections[2].exercises.map((e) => e.exerciseName)).toEqual(['C']);
  });

  it('links and unlinks supersets with the next exercise', () => {
    let state = withMain('A1', 'A2', 'B');
    const [a1] = main(state);
    state = reduce(state, { type: 'toggleLinkNext', id: a1.id });
    expect(main(state).map((e) => e.isSuperset)).toEqual([true, true, false]);
    state = reduce(state, { type: 'toggleLinkNext', id: a1.id });
    expect(main(state).every((e) => !e.isSuperset)).toBe(true);
  });

  it('swaps the movement but keeps the prescription', () => {
    let state = withMain('Back squat');
    const ex = main(state)[0];
    state = reduce(state, { type: 'updateExercise', draft: { ...ex, sets: 5, reps: '5', rpe: 8 } });
    state = reduce(state, { type: 'swapExercise', id: ex.id, template: tpl('Goblet squat', { equipment: 'dumbbell' }) });
    expect(main(state)[0]).toMatchObject({ exerciseName: 'Goblet squat', exerciseTemplateId: 't-Goblet squat', sets: 5, reps: '5', rpe: 8 });
    expect(main(state)[0].carried?.equipment).toBe('dumbbell');
  });

  it('adds, renames and removes sessions but never the last one', () => {
    let state = reduce(initialBuilderState(), { type: 'addSession' });
    expect(state.sessions.map((s) => s.title)).toEqual(['Day 1', 'Day 2']);
    expect(state.activeKey).toBe(state.sessions[1].key);
    state = reduce(state, { type: 'renameSession', key: state.sessions[1].key, title: 'Upper' });
    state = reduce(state, { type: 'removeSession', key: state.sessions[0].key });
    expect(state.sessions.map((s) => s.title)).toEqual(['Upper']);
    expect(reduce(state, { type: 'removeSession', key: state.sessions[0].key }).sessions).toHaveLength(1);
  });

  it('clears the selection when the selected exercise is removed', () => {
    let state = withMain('A');
    state = reduce(state, { type: 'removeExercise', id: main(state)[0].id });
    expect(main(state)).toHaveLength(0);
    expect(state.selectedExerciseId).toBeNull();
  });
});

describe('supersets', () => {
  const d = (id: string, group?: number): ExerciseDraft => ({
    id,
    exerciseTemplateId: '',
    exerciseName: id,
    sets: 3,
    reps: '10',
    rest: 60,
    rpe: 7,
    isSuperset: group !== undefined,
    supersetGroup: group,
  });

  it('splits a group that a drag separated into independent runs', () => {
    const result = normaliseSupersets([d('a', 1), d('b', 1), d('x'), d('c', 1), d('e', 1)]);
    expect(result.map((e) => e.supersetGroup)).toEqual([1, 1, undefined, 2, 2]);
  });

  it('drops a lone member left behind', () => {
    expect(normaliseSupersets([d('a', 1), d('x'), d('b', 1)]).every((e) => !e.isSuperset)).toBe(true);
  });

  it('extends a run when linking its last member to the next', () => {
    const result = toggleLinkWithNext([d('a', 1), d('b', 1), d('c')], 1);
    expect(result.map((e) => e.supersetGroup)).toEqual([1, 1, 1]);
  });
});
