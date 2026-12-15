import {
  exerciseRefId,
  type ExerciseLog,
  type SupersetProgress,
  type Task,
  type WorkoutDraft,
  type WorkoutLoggedSet,
  type WorkoutSetInput,
} from '@indy-kitty/shared';
import { getExerciseMetadata, type WorkoutBlock } from './workoutBlocks';

export interface HydratedProgress {
  extraExercises: Task[];
  currentBlockIndex: number;
  allBlockSets: Record<number, WorkoutSetInput[]>;
  supersetState: Record<number, SupersetProgress>;
  skippedBlocks: number[];
  substitutions: Record<string, Task>;
}

interface HydrateArgs {
  programmeBlocks: WorkoutBlock[];
  /** The session's logs from the server; empty when offline. */
  logs: ExerciseLog[];
  /** This device's draft; it wins over the server for anything it holds. */
  draft: WorkoutDraft | null;
  toDisplayWeight: (kg: number) => number;
}

const EMPTY: WorkoutSetInput = { weight: '', reps: '', rpe: '' };

export const hasInput = (row?: WorkoutSetInput | null): row is WorkoutSetInput =>
  !!row && !!(row.weight || row.reps || row.rpe);

export const supersetRounds = (exercises: Task[]) => Math.max(1, ...exercises.map((e) => getExerciseMetadata(e).sets));

const asTask = (ref: unknown): Task | null =>
  ref && typeof ref === 'object' && '_id' in ref ? (ref as Task) : null;

const completedSets = (log?: ExerciseLog) => (log?.sets ?? []).filter((s) => s.completed !== false);

/** Single block: one row per prescribed set, or more if more were logged. */
function singleRows(exercise: Task, log: ExerciseLog | undefined, draftRows: WorkoutSetInput[] | undefined, toDisplay: HydrateArgs['toDisplayWeight']) {
  const sets = completedSets(log);
  const count = Math.max(getExerciseMetadata(exercise).sets, draftRows?.length ?? 0, ...sets.map((s) => s.setNumber));
  return Array.from({ length: count }, (_, i) => {
    const local = draftRows?.[i];
    if (hasInput(local)) return local;
    const s = sets.find((x) => x.setNumber === i + 1);
    if (!s) return { ...EMPTY };
    return {
      weight: s.weight != null ? String(Math.round(toDisplay(s.weight) * 10) / 10) : '',
      reps: s.reps != null ? String(s.reps) : '',
      rpe: s.rpe != null ? String(s.rpe) : '',
    };
  });
}

/** First (round, pos) without a logged set, round by round; the last step when all are done. */
function supersetCursor(exercises: Task[], logged: Record<string, WorkoutLoggedSet[]>) {
  const rounds = supersetRounds(exercises);
  for (let round = 0; round < rounds; round++) {
    for (let pos = 0; pos < exercises.length; pos++) {
      if (!(logged[exercises[pos]._id] ?? []).some((s) => s.setNumber === round + 1)) return { round, pos };
    }
  }
  return { round: rounds - 1, pos: exercises.length - 1 };
}

function supersetProgress(
  exercises: Task[],
  logFor: (id: string) => ExerciseLog | undefined,
  saved: SupersetProgress | undefined,
  toDisplay: HydrateArgs['toDisplayWeight'],
): SupersetProgress {
  const inputs: Record<string, WorkoutSetInput> = {};
  const logged: Record<string, WorkoutLoggedSet[]> = {};
  const logIds: Record<string, string> = {};
  exercises.forEach((ex, pos) => {
    const log = logFor(ex._id);
    if (log) logIds[ex._id] = log._id;
    const server = completedSets(log).map((s) => ({ setNumber: s.setNumber, weight: s.weight, reps: s.reps }));
    const local = saved?.logged?.[ex._id] ?? [];
    logged[ex._id] = [...server.filter((s) => !local.some((l) => l.setNumber === s.setNumber)), ...local].sort(
      (a, b) => a.setNumber - b.setNumber,
    );
    completedSets(log).forEach((s) => {
      inputs[`${pos}:${s.setNumber - 1}`] = {
        weight: s.weight != null ? String(Math.round(toDisplay(s.weight) * 10) / 10) : '',
        reps: s.reps != null ? String(s.reps) : '',
        rpe: s.rpe != null ? String(s.rpe) : '',
      };
    });
  });
  Object.entries(saved?.inputs ?? {}).forEach(([key, row]) => {
    if (hasInput(row)) inputs[key] = row;
  });
  const cursor = saved ? { round: saved.round, pos: saved.pos } : supersetCursor(exercises, logged);
  return { inputs, logged, logIds: { ...logIds, ...saved?.logIds }, ...cursor };
}

function blockDone(block: WorkoutBlock, index: number, rows: Record<number, WorkoutSetInput[]>, supersets: Record<number, SupersetProgress>) {
  if (block.kind === 'superset') {
    const { logged } = supersets[index];
    const rounds = supersetRounds(block.exercises);
    return block.exercises.every((ex) => (logged[ex._id] ?? []).length >= rounds);
  }
  const target = getExerciseMetadata(block.exercises[0]).sets;
  return (rows[index] ?? []).filter(hasInput).length >= target;
}

/**
 * Rebuilds the player from what the server has logged plus this device's draft,
 * so a reopened session continues where it left off (and set 1 is never
 * overwritten by an empty row). Works with either source missing.
 */
export function hydrateWorkoutProgress({ programmeBlocks, logs, draft, toDisplayWeight }: HydrateArgs): HydratedProgress {
  const logFor = (id: string) => logs.find((l) => exerciseRefId(l.exercise) === id);
  const programmeIds = new Set(programmeBlocks.flatMap((b) => b.exercises.map((e) => e._id)));

  const extraExercises = [...(draft?.extraExercises ?? [])];
  logs.forEach((log) => {
    const ex = asTask(log.exercise);
    if (ex && !programmeIds.has(ex._id) && !extraExercises.some((e) => e._id === ex._id)) extraExercises.push(ex);
  });
  const blocks: WorkoutBlock[] = [...programmeBlocks, ...extraExercises.map((e) => ({ kind: 'single' as const, exercises: [e] }))];

  const allBlockSets: Record<number, WorkoutSetInput[]> = {};
  const supersetState: Record<number, SupersetProgress> = {};
  blocks.forEach((block, i) => {
    if (block.kind === 'superset') {
      supersetState[i] = supersetProgress(block.exercises, logFor, draft?.supersetState?.[i], toDisplayWeight);
    } else {
      allBlockSets[i] = singleRows(block.exercises[0], logFor(block.exercises[0]._id), draft?.allBlockSets?.[i], toDisplayWeight);
    }
  });

  const substitutions: Record<string, Task> = {};
  if (draft?.substitutions) {
    Object.assign(substitutions, draft.substitutions);
  } else {
    logs.forEach((log) => {
      const sub = asTask(log.substitutedExercise);
      const id = exerciseRefId(log.exercise);
      if (sub && id) substitutions[id] = sub;
    });
  }

  const saved = draft?.currentBlockIndex;
  const firstOpen = blocks.findIndex((b, i) => !blockDone(b, i, allBlockSets, supersetState));
  const currentBlockIndex =
    typeof saved === 'number' && saved >= 0 && saved < blocks.length ? saved : firstOpen >= 0 ? firstOpen : Math.max(0, blocks.length - 1);

  return { extraExercises, currentBlockIndex, allBlockSets, supersetState, skippedBlocks: draft?.skippedBlocks ?? [], substitutions };
}
