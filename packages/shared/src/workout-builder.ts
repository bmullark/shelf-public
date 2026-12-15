import type { Task } from './types';
import type { WorkoutMetadata } from './types-workout';

/**
 * Canonical workout-builder model shared by the web and mobile builders.
 *
 * Both platforms drive their builder UI from `WorkoutBuilderState` and submit via
 * `buildWorkoutPayload`, which targets the canonical `WorkoutMetadata` (player)
 * shape so built workouts play back in the active-session player. Keeping this in
 * `@indy-kitty/shared` prevents the two builders from drifting into incompatible
 * `metadata.workout` shapes again.
 */

export type WorkoutType = 'standard' | 'circuit';
export type SectionType = 'warmup' | 'main' | 'cooldown';

/** A single exercise row while building (client-side draft, not yet persisted). */
export interface ExerciseDraft {
  id: string; // client-only id
  exerciseTemplateId: string; // maps to Task.type (the exercise template)
  exerciseName: string;
  sets: number;
  reps: string; // "10" or "8-12"
  rest: number; // seconds
  rpe: number; // 1-10
  isSuperset: boolean;
  supersetGroup?: number; // members sharing a number form one superset
  duration?: number; // circuit only, seconds
  notes?: string;
  tempo?: string; // e.g. "3010" or "X"
  /**
   * Persisted `metadata.workout` fields the builder doesn't edit (video, per-set
   * prescription, equipment, original "8/9/10" RPE / `60"` rest labels …),
   * carried through an edit so saving doesn't strip them. Set by
   * `parseWorkoutSections`.
   */
  carried?: WorkoutMetadata;
}

const CARRIED_KEYS = [
  'videoUrl',
  'perSet',
  'equipment',
  'muscleGroups',
  'tempoBreakdown',
  'tempo',
  'rpe',
  'rest',
  'isTimed',
  'category',
] as const satisfies readonly (keyof WorkoutMetadata)[];

function pickCarried(workout: WorkoutMetadata): WorkoutMetadata | undefined {
  const out: Record<string, unknown> = {};
  for (const key of CARRIED_KEYS) {
    if (workout[key] !== undefined && workout[key] !== null) out[key] = workout[key];
  }
  return Object.keys(out).length ? (out as WorkoutMetadata) : undefined;
}

const leadingInt = (value: unknown): number => parseInt(String(value ?? ''), 10);

/**
 * Builder-edited fields win; carried fields fill the rest. Original labels
 * ("8/9/10" RPE, `60"` rest) and the tempo breakdown are kept only while the
 * edited value still matches them.
 */
function mergeCarried(ex: ExerciseDraft, workout: WorkoutMetadata): WorkoutMetadata {
  const carried = ex.carried;
  if (!carried) return workout;
  const { tempo: carriedTempo, tempoBreakdown, rpe, rest, ...others } = carried;
  const merged: WorkoutMetadata = { ...others, ...workout };
  if (rpe && leadingInt(rpe) === ex.rpe) merged.rpe = rpe;
  if (rest && leadingInt(rest) === ex.rest) merged.rest = rest;
  if (tempoBreakdown && carriedTempo && carriedTempo === ex.tempo) merged.tempoBreakdown = tempoBreakdown;
  return merged;
}

export interface WorkoutSectionDraft {
  type: SectionType;
  exercises: ExerciseDraft[];
}

export interface WorkoutBuilderState {
  name: string;
  description: string;
  workoutType: WorkoutType;
  circuitRounds: number;
  restBetweenRounds: number;
  sections: WorkoutSectionDraft[];
  /**
   * Where a newly-built plan (workout day) is saved: `null` creates a new
   * workout List (an individual plan / new programme); a List id appends this
   * plan as another day of that existing programme. Ignored by the edit flow.
   */
  targetProgrammeListId?: string | null;
}

/** One exercise Task to create (list + parent are attached at submit time). */
export interface WorkoutExercisePayload {
  title: string;
  /**
   * Exercise-template id. Omitted when the source exercise has no template ref
   * (seeded/older exercises store their data in `metadata.workout`, not a `type`
   * ref) — sending an empty string would fail the backend `isMongoId` validator.
   */
  type?: string;
  state: 'todo';
  metadata: { workout: WorkoutMetadata };
}

export interface WorkoutListPayload {
  name: string;
  type: 'workout';
  settings?: Record<string, unknown>;
}

/**
 * The workout-day (plan) parent Task. Exercises are created as its children
 * (`parent: dayId`); the day itself is a top-level task of its workout List —
 * this is the layer the mobile builder historically skipped, which made every
 * exercise render as its own one-exercise "workout" in `WorkoutPhaseScreen`.
 */
export interface WorkoutDayPayload {
  title: string;
  description?: string;
  state: 'todo';
  metadata: { workout: WorkoutMetadata };
}

export interface WorkoutPayload {
  list: WorkoutListPayload;
  exercises: WorkoutExercisePayload[];
}

export const SECTION_ORDER: SectionType[] = ['warmup', 'main', 'cooldown'];

export const SECTION_LABEL: Record<SectionType, string> = {
  warmup: 'Warmup',
  main: 'Main Workout',
  cooldown: 'Cooldown',
};

/**
 * Maps a builder section to the canonical `metadata.workout.type` the player
 * reads. NOTE: the "main" section is stored as `'exercise'` — the backend groups
 * `type === 'exercise'` into the player's *main* bucket
 * (`backend/src/routes/workouts.js`). Writing `'main'` (as the mobile builder
 * historically did) hides those exercises from playback.
 */
const SECTION_TO_METADATA_TYPE: Record<SectionType, 'warmup' | 'exercise' | 'cooldown'> = {
  warmup: 'warmup',
  main: 'exercise',
  cooldown: 'cooldown',
};

/** 0 → "A", 25 → "Z", 26 → "AA" … for set-group letters. */
export function setGroupLetter(index: number): string {
  let n = index;
  let out = '';
  do {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return out;
}

/**
 * Pure mapping from builder state → the create-list + create-task payloads,
 * targeting the canonical `WorkoutMetadata` (player) shape so built workouts play
 * back in the active-session player. Exercises are emitted in section order
 * (warmup → main → cooldown); set-group letters ascend across that order and
 * superset members share a letter, so the player's
 * `sort(setGroup, exerciseId)` preserves the intended sequence.
 */
export function buildWorkoutPayload(state: WorkoutBuilderState): WorkoutPayload {
  const isCircuit = state.workoutType === 'circuit';
  const exercises: WorkoutExercisePayload[] = [];
  let groupIndex = 0;

  for (const sectionType of SECTION_ORDER) {
    const section = state.sections.find((s) => s.type === sectionType);
    if (!section || section.exercises.length === 0) continue;

    const letterByGroupKey = new Map<string, string>();
    const memberCountByGroupKey = new Map<string, number>();

    for (const ex of section.exercises) {
      const groupKey =
        ex.isSuperset && ex.supersetGroup !== undefined
          ? `ss-${ex.supersetGroup}`
          : `solo-${ex.id}`;

      let letter = letterByGroupKey.get(groupKey);
      if (!letter) {
        letter = setGroupLetter(groupIndex++);
        letterByGroupKey.set(groupKey, letter);
      }
      const memberNumber = (memberCountByGroupKey.get(groupKey) ?? 0) + 1;
      memberCountByGroupKey.set(groupKey, memberNumber);

      const base: WorkoutMetadata = {
        type: SECTION_TO_METADATA_TYPE[sectionType],
        setGroup: letter,
        exerciseId: `${letter}${memberNumber}`,
        sets: String(ex.sets),
        reps: ex.reps,
        rpe: String(ex.rpe),
        rest: String(ex.rest),
        restSeconds: ex.rest,
      };
      const tempo = ex.tempo?.trim();
      if (tempo) base.tempo = tempo;
      const workout = mergeCarried(ex, base);

      if (isCircuit && ex.duration !== undefined) {
        workout.isTimed = true;
        workout.durationString = `${ex.duration}s`;
      }
      const notes = (ex.notes ?? '')
        .split('\n')
        .map((n) => n.trim())
        .filter(Boolean);
      if (notes.length) {
        workout.notes = notes;
      }

      exercises.push({
        title: ex.exerciseName,
        // Only carry a real template id; empty string fails backend validation.
        ...(ex.exerciseTemplateId ? { type: ex.exerciseTemplateId } : {}),
        state: 'todo',
        metadata: { workout },
      });
    }
  }

  const list: WorkoutPayload['list'] = {
    name: state.name.trim(),
    type: 'workout',
  };
  if (isCircuit) {
    list.settings = {
      workout: {
        workoutType: 'circuit',
        circuitRounds: state.circuitRounds,
        restBetweenRounds: state.restBetweenRounds,
      },
    };
  }

  return { list, exercises };
}

/**
 * Builds the workout-day (plan) parent Task from builder state, carrying the
 * section counts the day overview reads. The plan's exercises (from
 * `buildWorkoutPayload`) are persisted as this day's children.
 */
export function buildWorkoutDayPayload(state: WorkoutBuilderState): WorkoutDayPayload {
  let warmupCount = 0;
  let mainCount = 0;
  let totalExercises = 0;
  for (const section of state.sections) {
    const n = section.exercises.length;
    totalExercises += n;
    if (section.type === 'warmup') warmupCount = n;
    if (section.type === 'main') mainCount = n;
  }

  const description = state.description.trim();
  return {
    title: state.name.trim(),
    ...(description ? { description } : {}),
    state: 'todo',
    metadata: {
      workout: { warmupCount, setCount: mainCount, totalExercises },
    },
  };
}

/**
 * The next unused set-group letter after those already present on a workout day,
 * so an inline-added exercise sorts after the existing ones in the player.
 */
export function nextSetGroupLetter(existing: Task[]): string {
  let maxIndex = -1;
  for (const t of existing) {
    const letter = t.metadata?.workout?.setGroup;
    if (typeof letter === 'string' && letter.length === 1) {
      maxIndex = Math.max(maxIndex, letter.charCodeAt(0) - 65);
    }
  }
  return setGroupLetter(maxIndex + 1);
}

/**
 * Canonical create-payload for a single exercise added directly to a workout day
 * (e.g. from the day overview's "Add exercise"). Gives it player-shape metadata
 * with sensible defaults and a set-group that sorts after the day's existing
 * exercises; the user can refine params afterwards in the editor.
 */
export function buildDayExercisePayload(
  sectionType: SectionType,
  existing: Task[],
  template: { _id: string; title: string }
): WorkoutExercisePayload {
  const letter = nextSetGroupLetter(existing);
  return {
    title: template.title,
    type: template._id,
    state: 'todo',
    metadata: {
      workout: {
        type: SECTION_TO_METADATA_TYPE[sectionType],
        setGroup: letter,
        exerciseId: `${letter}1`,
        sets: '3',
        reps: '10',
        rpe: '7',
        rest: '90',
        restSeconds: 90,
      },
    },
  };
}

/** The update payload for swapping a planned exercise to a different movement. */
export interface SwapExerciseData {
  title: string;
  type?: string;
  description: string;
  metadata: { workout: WorkoutMetadata };
}

/**
 * Builds the update for swapping a planned exercise to a different movement while
 * keeping it in place: the prescription and slot (`sets/reps/rest/rpe`,
 * `setGroup`, `exerciseId`, section `type`, tempo) are preserved from the
 * existing exercise, and the movement identity + descriptive fields
 * (`title`, template `type`, `description`, `muscleGroups`, `equipment`,
 * `videoUrl`, `notes`) are adopted from the chosen template. Lets a user quickly
 * change an exercise from the day overview without re-entering its parameters.
 */
export function buildSwappedExercisePayload(existing: Task, template: Task): SwapExerciseData {
  const w = existing.metadata?.workout ?? {};
  const tw = template.metadata?.workout ?? {};
  const workout: WorkoutMetadata = {
    // Prescription + slot — preserved so the swap keeps its place and parameters.
    ...(w.type ? { type: w.type } : {}),
    ...(w.setGroup ? { setGroup: w.setGroup } : {}),
    ...(w.exerciseId ? { exerciseId: w.exerciseId } : {}),
    ...(w.sets !== undefined ? { sets: w.sets } : {}),
    ...(w.reps !== undefined ? { reps: w.reps } : {}),
    ...(w.rpe !== undefined ? { rpe: w.rpe } : {}),
    ...(w.rest !== undefined ? { rest: w.rest } : {}),
    ...(w.restSeconds !== undefined ? { restSeconds: w.restSeconds } : {}),
    ...(w.isTimed !== undefined ? { isTimed: w.isTimed } : {}),
    ...(w.durationString ? { durationString: w.durationString } : {}),
    ...(w.tempo ? { tempo: w.tempo } : {}),
    ...(w.tempoBreakdown ? { tempoBreakdown: w.tempoBreakdown } : {}),
    // Movement identity — adopted from the new exercise template.
    ...(tw.muscleGroups ? { muscleGroups: tw.muscleGroups } : {}),
    ...(tw.equipment ? { equipment: tw.equipment } : {}),
    ...(tw.videoUrl ? { videoUrl: tw.videoUrl } : {}),
    ...(tw.notes ? { notes: tw.notes } : {}),
  };
  return {
    title: template.title,
    // Only carry a real template id; empty string fails backend validation.
    ...(template._id ? { type: template._id } : {}),
    description: template.description ?? '',
    metadata: { workout },
  };
}

/** Flattens sections into a single list in the same order `buildWorkoutPayload` emits. */
export function flattenExercises(state: WorkoutBuilderState): ExerciseDraft[] {
  const flat: ExerciseDraft[] = [];
  for (const sectionType of SECTION_ORDER) {
    const section = state.sections.find((s) => s.type === sectionType);
    if (section) flat.push(...section.exercises);
  }
  return flat;
}

const METADATA_TYPE_TO_SECTION = (type: unknown): SectionType => {
  if (type === 'warmup') return 'warmup';
  if (type === 'cooldown') return 'cooldown';
  return 'main'; // 'exercise', legacy 'main', or missing → main bucket
};

const toNumber = (value: unknown, fallback: number): number => {
  const n = parseInt(String(value ?? ''), 10);
  return Number.isFinite(n) ? n : fallback;
};

const templateIdOf = (task: Task): string => {
  const t = task.type;
  if (!t) return '';
  return typeof t === 'string' ? t : t._id;
};

/**
 * Reverses persisted exercise Tasks back into builder sections so an existing
 * workout can be loaded into the builder for editing. Superset membership is
 * reconstructed from shared `setGroup` letters (a letter with 2+ members is a
 * superset); each draft's `id` is the source Task `_id` so edits can be diffed
 * back onto the originals (see `diffWorkoutTasks`).
 */
export function parseWorkoutSections(tasks: Task[]): WorkoutSectionDraft[] {
  const sections: WorkoutSectionDraft[] = emptyBuilderSections();

  for (const task of tasks) {
    const workout: WorkoutMetadata = task.metadata?.workout ?? {};
    const sectionType = METADATA_TYPE_TO_SECTION(workout.type);
    const durationString = workout.durationString;

    const draft: ExerciseDraft = {
      id: task._id,
      exerciseTemplateId: templateIdOf(task),
      exerciseName: task.title,
      sets: toNumber(workout.sets, 3),
      reps: workout.reps ?? '10',
      rest: workout.restSeconds ?? toNumber(workout.rest, 90),
      rpe: toNumber(workout.rpe, 7),
      isSuperset: false,
      duration: durationString ? toNumber(durationString, 45) : undefined,
      notes: workout.notes?.length ? workout.notes.join('\n') : undefined,
      tempo: workout.tempo || undefined,
      carried: pickCarried(workout),
      // setGroup retained transiently for superset reconstruction below
      supersetGroup: undefined,
    };
    (draft as ExerciseDraft & { _setGroup?: string })._setGroup = workout.setGroup;

    const section = sections.find((s) => s.type === sectionType)!;
    section.exercises.push(draft);
  }

  // Reconstruct supersets: within a section, a setGroup letter shared by 2+
  // exercises is a superset. Assign a stable numeric group per such letter.
  for (const section of sections) {
    const countByLetter = new Map<string, number>();
    for (const ex of section.exercises) {
      const letter = (ex as ExerciseDraft & { _setGroup?: string })._setGroup;
      if (letter) countByLetter.set(letter, (countByLetter.get(letter) ?? 0) + 1);
    }
    const groupNumberByLetter = new Map<string, number>();
    let nextGroup = 1;
    for (const ex of section.exercises) {
      const draft = ex as ExerciseDraft & { _setGroup?: string };
      const letter = draft._setGroup;
      if (letter && (countByLetter.get(letter) ?? 0) > 1) {
        let group = groupNumberByLetter.get(letter);
        if (group === undefined) {
          group = nextGroup++;
          groupNumberByLetter.set(letter, group);
        }
        draft.isSuperset = true;
        draft.supersetGroup = group;
      }
      delete draft._setGroup;
    }
  }

  return sections;
}

const emptyBuilderSections = (): WorkoutSectionDraft[] => [
  { type: 'warmup', exercises: [] },
  { type: 'main', exercises: [] },
  { type: 'cooldown', exercises: [] },
];

export interface WorkoutTaskDiff {
  /** New exercises to create as children of the workout day. */
  toCreate: WorkoutExercisePayload[];
  /** Existing exercises whose params/order changed. */
  toUpdate: { id: string; data: Pick<WorkoutExercisePayload, 'title' | 'type' | 'state' | 'metadata'> }[];
  /** Existing exercise ids removed from the workout. */
  toDeleteIds: string[];
}

/**
 * Diffs the current builder state against the workout day's existing exercise
 * Tasks, producing the create/update/delete operations needed to persist an edit.
 * Drafts loaded via `parseWorkoutSections` carry their source Task `_id` as
 * `draft.id`; drafts added in the builder carry client ids that won't match any
 * existing task and are therefore created.
 */
export function diffWorkoutTasks(existing: Task[], state: WorkoutBuilderState): WorkoutTaskDiff {
  const payload = buildWorkoutPayload(state).exercises;
  const drafts = flattenExercises(state);
  const existingIds = new Set(existing.map((t) => t._id));
  const keptIds = new Set<string>();

  const toCreate: WorkoutExercisePayload[] = [];
  const toUpdate: WorkoutTaskDiff['toUpdate'] = [];

  drafts.forEach((draft, i) => {
    const ex = payload[i];
    if (existingIds.has(draft.id)) {
      keptIds.add(draft.id);
      toUpdate.push({
        id: draft.id,
        data: {
          title: ex.title,
          state: ex.state,
          metadata: ex.metadata,
          // Omit type entirely when there's no template ref (see WorkoutExercisePayload).
          ...(ex.type ? { type: ex.type } : {}),
        },
      });
    } else {
      toCreate.push(ex);
    }
  });

  const toDeleteIds = existing.map((t) => t._id).filter((id) => !keptIds.has(id));

  return { toCreate, toUpdate, toDeleteIds };
}
