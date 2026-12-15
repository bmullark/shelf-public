import type { Task } from './types';

// Workout-specific types

export interface TempoBreakdown {
  eccentric: number;
  bottomPause: number;
  concentric: number;
  topPause: number;
}

export interface WorkoutMetadata {
  // Exercise identification
  exerciseId?: string;
  setGroup?: string;
  category?: string;
  type?: 'warmup' | 'exercise' | 'cooldown';

  // Exercise-template classification (structured; set on isTemplate exercises so
  // the picker can filter the bank). Muscle group historically lived only in the
  // prose `description`; these give it a reliable structured home.
  // An exercise can hit several muscle groups (e.g. push-ups → chest + triceps),
  // so the canonical field is the `muscleGroups` array. `muscleGroup` (singular)
  // is the legacy field, still read as a fallback for un-backfilled templates.
  muscleGroups?: string[];
  /** @deprecated use `muscleGroups`; retained for backward-compat reads. */
  muscleGroup?: string;
  equipment?: string;

  // For workout days (parent tasks)
  phase?: string;
  day?: string;
  warmupCount?: number;
  setCount?: number;
  totalExercises?: number;

  // Exercise parameters
  sets?: string;
  reps?: string;
  tempo?: string;
  rest?: string;
  rpe?: string;
  /**
   * Per-set prescription when sets differ (e.g. reps 12/10/8 at RPE 8/9/10, from
   * the spreadsheet importer). `reps` / `rpe` above hold the "12/10/8" summary.
   */
  perSet?: { reps?: string | null; tempo?: string | null; rpe?: string | null }[];

  // Timing
  isTimed?: boolean;
  durationString?: string;
  restSeconds?: number;

  // Instructions
  notes?: string[];

  // Tempo breakdown
  tempoBreakdown?: TempoBreakdown;

  // Video reference
  videoUrl?: string;
}

export interface ExerciseSet {
  setNumber: number;
  weight?: number;
  reps?: number;
  rpe?: number;
  completed: boolean;
  notes?: string;
  timestamp: Date | string;
}

/** A Task reference on a log — a raw id, or populated with title/metadata by the API. */
export interface PopulatedExerciseRef {
  _id: string;
  title?: string;
  metadata?: unknown;
}
export type ExerciseRef = string | PopulatedExerciseRef;

export interface ExerciseLog {
  _id: string;
  user: string;
  workoutSession: string;
  /** The prescribed slot exercise (populated with `title` in history responses). */
  exercise: ExerciseRef;
  /**
   * Set when the user swapped the prescribed exercise for another during the
   * session — the exercise actually performed. Populated with `title` in history
   * so the swap can be surfaced ("did X instead" / "substitute for Y").
   */
  substitutedExercise?: ExerciseRef | null;
  sets: ExerciseSet[];
  completed: boolean;
  skipped: boolean;
  skipReason?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  totalVolume?: number;
}

export interface PersonalRecord {
  exercise: string;
  type: 'max_weight' | 'max_reps' | 'max_volume';
  value: number;
  previousBest?: number;
  improvement?: number;
}

export interface WorkoutSessionMetadata {
  deviceType?: string;
  appVersion?: string;
  location?: string;
  bodyweight?: number;
  mood?: 'great' | 'good' | 'okay' | 'tired' | 'poor';
}

export interface WorkoutSession {
  _id: string;
  user: string;
  /** Populated (the workout-day Task) on GET /workouts/sessions/:id; read it with `idOf`. */
  workoutDay: string | { _id: string; title?: string };
  phase?: string;
  startTime: Date | string;
  endTime?: Date | string;
  duration?: number;
  status: 'in_progress' | 'completed' | 'abandoned';
  totalExercises: number;
  completedExercises: number;
  skippedExercises: number;
  notes?: string;
  overallRPE?: number;
  personalRecords?: PersonalRecord[];
  metadata?: WorkoutSessionMetadata;
  createdAt: string;
  updatedAt: string;
  completionPercentage?: number;
  /** Virtual, populated by `GET /workouts/sessions/:id` (exercise populated with title). */
  exerciseLogs?: ExerciseLog[];
}

export interface StartWorkoutSessionRequest {
  workoutDayId: string;
  phaseId?: string;
  deviceType?: string;
  appVersion?: string;
}

export interface StartWorkoutSessionResponse {
  session: WorkoutSession;
  /** True when an unfinished session for the same day was picked up instead of creating one. */
  resumed?: boolean;
}

/** One set row in the workout player, as typed (weight in the user's display unit). */
export interface WorkoutSetInput {
  weight: string;
  reps: string;
  rpe: string;
}

/** A set that has been sent (or queued) — weight in kg. */
export interface WorkoutLoggedSet {
  setNumber: number;
  weight?: number;
  reps?: number;
  rpe?: number;
}

/** Where the athlete is up to in a superset block. Inputs are keyed `${pos}:${round}`. */
export interface SupersetProgress {
  inputs: Record<string, WorkoutSetInput>;
  round: number;
  pos: number;
  logged: Record<string, WorkoutLoggedSet[]>;
  logIds: Record<string, string>;
}

/**
 * The player's on-device copy of an unfinished session, so it survives restarts
 * and works with no connection. Block maps are keyed by block index.
 */
export interface WorkoutDraft {
  workoutDayId?: string;
  /** The session's exercises, so the player can open offline. */
  exercises?: Task[];
  /** Exercises added during the workout, each its own block after the programme's. */
  extraExercises?: Task[];
  currentBlockIndex?: number;
  allBlockSets?: Record<number, WorkoutSetInput[]>;
  supersetState?: Record<number, SupersetProgress>;
  skippedBlocks?: number[];
  /** Swaps keyed by the programmed exercise's id. */
  substitutions?: Record<string, Task>;
}

/** A completion recorded offline, sent once the session's sets have synced. */
export interface PendingWorkoutCompletion {
  sessionId: string;
  workoutDayId: string;
  endTime: string;
}

export interface UpdateWorkoutSessionRequest {
  status?: 'in_progress' | 'completed' | 'abandoned';
  notes?: string;
  overallRPE?: number;
  endTime?: Date | string;
  metadata?: Partial<WorkoutSessionMetadata>;
}

export interface LogExerciseSetRequest {
  setNumber: number;
  weight?: number;
  reps?: number;
  rpe?: number;
  notes?: string;
}

export interface UpdateExerciseLogRequest {
  completed?: boolean;
  skipped?: boolean;
  skipReason?: string;
  notes?: string;
}

/** A single personal-best record: `value` is the metric, the rest is context. */
export interface PersonalBestRecord {
  value: number;
  weight?: number;
  reps?: number;
  date?: string;
  logId?: string;
}

export interface ExerciseHistory {
  exercise: any; // Task
  recentLogs: ExerciseLog[];
  personalBest: {
    weight?: PersonalBestRecord | null;
    reps?: PersonalBestRecord | null;
    volume?: PersonalBestRecord | null;
  };
  averagePerformance?: {
    weight: number;
    reps: number;
  };
}

export interface WorkoutDayExercises {
  workoutDay: any; // Task
  exercises: {
    warmup: any[]; // Task[]
    main: any[]; // Task[]
    cooldown: any[]; // Task[]
    all: any[]; // Task[]
  };
}

export interface WorkoutSessionsResponse {
  sessions: WorkoutSession[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

// ── Round timer (BJJ / boxing / circuits) ──────────────────────────────────

export interface RoundTimerConfig {
  /** Number of work rounds; `null` runs until stopped. */
  rounds: number | null;
  roundSeconds: number;
  /** Rest between rounds (none after the final round). */
  restSeconds: number;
  /** Count-in before round 1. */
  countInSeconds: number;
  /** Warning cue this many seconds before a round ends; 0 disables it. */
  warningSeconds: number;
}

export type RoundTimerPhase = 'countIn' | 'work' | 'rest' | 'done';

export interface RoundTimerSnapshot {
  phase: RoundTimerPhase;
  /** 1-based round the phase belongs to (rest belongs to the round just finished). */
  round: number;
  /** Seconds left in the current phase (fractional). */
  remainingSeconds: number;
  phaseSeconds: number;
}

/** Audible cue fired on a phase transition or warning threshold. */
export type RoundTimerCue = 'countdown' | 'roundStart' | 'warning' | 'roundEnd' | 'finish';

export interface RoundTimerScheduledCue {
  /** Offset from timer start, in ms of timer time (excludes pauses). */
  atMs: number;
  cue: RoundTimerCue;
  round: number;
}

export interface RoundTimerPreset {
  key: string;
  label: string;
  config: RoundTimerConfig;
}
