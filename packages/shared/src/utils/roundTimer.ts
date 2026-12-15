import type {
  RoundTimerConfig,
  RoundTimerCue,
  RoundTimerPreset,
  RoundTimerScheduledCue,
  RoundTimerSnapshot,
} from '../types-workout';

export const ROUND_TIMER_LIMITS = {
  maxRounds: 99,
  maxRoundSeconds: 60 * 60,
  maxRestSeconds: 30 * 60,
  maxCountInSeconds: 60,
} as const;

export const DEFAULT_ROUND_TIMER_CONFIG: RoundTimerConfig = {
  rounds: 5,
  roundSeconds: 5 * 60,
  restSeconds: 60,
  countInSeconds: 10,
  warningSeconds: 10,
};

export const ROUND_TIMER_PRESETS: RoundTimerPreset[] = [
  { key: 'bjj', label: 'BJJ', config: { rounds: 6, roundSeconds: 300, restSeconds: 60, countInSeconds: 10, warningSeconds: 30 } },
  { key: 'boxing', label: 'Boxing', config: { rounds: 12, roundSeconds: 180, restSeconds: 60, countInSeconds: 10, warningSeconds: 10 } },
  { key: 'mma', label: 'MMA', config: { rounds: 3, roundSeconds: 300, restSeconds: 60, countInSeconds: 10, warningSeconds: 10 } },
  { key: 'tabata', label: 'Tabata', config: { rounds: 8, roundSeconds: 20, restSeconds: 10, countInSeconds: 10, warningSeconds: 0 } },
  { key: 'circuit', label: 'Circuit', config: { rounds: null, roundSeconds: 45, restSeconds: 15, countInSeconds: 10, warningSeconds: 0 } },
];

const clampInt = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(Number.isFinite(value) ? value : min)));

export const clampRoundTimerConfig = (config: RoundTimerConfig): RoundTimerConfig => {
  const roundSeconds = clampInt(config.roundSeconds, 1, ROUND_TIMER_LIMITS.maxRoundSeconds);
  return {
    rounds: config.rounds === null ? null : clampInt(config.rounds, 1, ROUND_TIMER_LIMITS.maxRounds),
    roundSeconds,
    restSeconds: clampInt(config.restSeconds, 0, ROUND_TIMER_LIMITS.maxRestSeconds),
    countInSeconds: clampInt(config.countInSeconds, 0, ROUND_TIMER_LIMITS.maxCountInSeconds),
    warningSeconds: clampInt(config.warningSeconds, 0, roundSeconds - 1),
  };
};

/** Total running time in seconds, or `null` when the timer runs until stopped. */
export const roundTimerTotalSeconds = (config: RoundTimerConfig): number | null => {
  if (config.rounds === null) return null;
  return config.countInSeconds + config.rounds * config.roundSeconds + (config.rounds - 1) * config.restSeconds;
};

/** Where the timer is `elapsedMs` of running time after it started. */
export const roundTimerSnapshot = (config: RoundTimerConfig, elapsedMs: number): RoundTimerSnapshot => {
  const t = Math.max(0, elapsedMs) / 1000;
  const { countInSeconds, roundSeconds, restSeconds, rounds } = config;

  if (t < countInSeconds) {
    return { phase: 'countIn', round: 1, remainingSeconds: countInSeconds - t, phaseSeconds: countInSeconds };
  }

  const inRounds = t - countInSeconds;
  const cycle = roundSeconds + restSeconds;
  if (rounds !== null && inRounds >= rounds * cycle - restSeconds) {
    return { phase: 'done', round: rounds, remainingSeconds: 0, phaseSeconds: 0 };
  }

  const index = Math.floor(inRounds / cycle);
  const inCycle = inRounds - index * cycle;
  if (inCycle < roundSeconds) {
    return { phase: 'work', round: index + 1, remainingSeconds: roundSeconds - inCycle, phaseSeconds: roundSeconds };
  }
  return { phase: 'rest', round: index + 1, remainingSeconds: cycle - inCycle, phaseSeconds: restSeconds };
};

const wholeSeconds = (s: RoundTimerSnapshot) => Math.ceil(s.remainingSeconds);

/**
 * The cue to play when the timer moves from `prev` to `next`. `prev` is null on
 * the first tick after starting. A large jump (app resumed after a while) only
 * yields the cue for the phase it landed in, never a backlog.
 */
export const roundTimerCue = (
  config: RoundTimerConfig,
  prev: RoundTimerSnapshot | null,
  next: RoundTimerSnapshot,
): RoundTimerCue | null => {
  const phaseChanged = !prev || prev.phase !== next.phase || prev.round !== next.round;

  if (phaseChanged) {
    if (next.phase === 'done') return 'finish';
    if (next.phase === 'work') return 'roundStart';
    if (next.phase === 'rest') return 'roundEnd';
  }

  if (next.phase === 'countIn' || next.phase === 'rest') {
    const left = wholeSeconds(next);
    if (left >= 1 && left <= 3 && (phaseChanged || wholeSeconds(prev!) !== left)) return 'countdown';
    return null;
  }

  if (next.phase === 'work' && prev && !phaseChanged && config.warningSeconds > 0) {
    if (prev.remainingSeconds > config.warningSeconds && next.remainingSeconds <= config.warningSeconds) {
      return 'warning';
    }
  }
  return null;
};

/**
 * Phase-transition and warning cues after `fromMs` (exclusive) up to
 * `fromMs + horizonMs`, capped at `limit`. Used to pre-schedule alarms while the
 * app is backgrounded. Per-second count-in beeps are omitted.
 */
export const upcomingRoundTimerCues = (
  config: RoundTimerConfig,
  fromMs: number,
  horizonMs: number,
  limit: number,
): RoundTimerScheduledCue[] => {
  const cues: RoundTimerScheduledCue[] = [];
  const endMs = fromMs + horizonMs;
  const push = (atMs: number, cue: RoundTimerCue, round: number) => {
    if (atMs > fromMs && atMs <= endMs && cues.length < limit) cues.push({ atMs, cue, round });
  };

  const { countInSeconds, roundSeconds, restSeconds, rounds, warningSeconds } = config;
  const cycleMs = (roundSeconds + restSeconds) * 1000;
  const firstRound = Math.max(1, Math.floor((fromMs - countInSeconds * 1000) / cycleMs) + 1);

  for (let round = firstRound; rounds === null || round <= rounds; round++) {
    const startMs = (countInSeconds + (round - 1) * (roundSeconds + restSeconds)) * 1000;
    if (startMs > endMs || cues.length >= limit) break;
    const endOfRoundMs = startMs + roundSeconds * 1000;
    push(startMs, 'roundStart', round);
    if (warningSeconds > 0) push(endOfRoundMs - warningSeconds * 1000, 'warning', round);
    const isFinal = rounds !== null && round === rounds;
    if (isFinal) push(endOfRoundMs, 'finish', round);
    else if (restSeconds > 0) push(endOfRoundMs, 'roundEnd', round);
  }
  return cues;
};

/** Running time at which the current phase ends — used to skip a phase. */
export const roundTimerPhaseEndMs = (config: RoundTimerConfig, elapsedMs: number): number => {
  const snap = roundTimerSnapshot(config, elapsedMs);
  if (snap.phase === 'done') return Math.max(0, elapsedMs);
  return Math.max(0, elapsedMs) + snap.remainingSeconds * 1000;
};

/** `m:ss` (or `h:mm:ss`), rounding up so a countdown never shows 0:00 early. */
export const formatTimerClock = (seconds: number): string => {
  const s = Math.max(0, Math.ceil(seconds));
  if (s >= 3600) {
    const h = Math.floor(s / 3600);
    return `${h}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Human copy for a cue, e.g. for a background alarm notification. */
export const roundTimerCueText = (
  config: RoundTimerConfig,
  cue: RoundTimerScheduledCue,
): { title: string; body?: string } => {
  switch (cue.cue) {
    case 'roundStart':
      return { title: `Round ${cue.round} — go!`, body: `${formatTimerClock(config.roundSeconds)} on the clock` };
    case 'warning':
      return { title: `${config.warningSeconds}s left`, body: `Round ${cue.round}` };
    case 'roundEnd':
      return { title: `Round ${cue.round} done`, body: `Rest ${formatTimerClock(config.restSeconds)}` };
    case 'finish':
      return { title: 'Time!', body: `${cue.round} round${cue.round === 1 ? '' : 's'} complete` };
    default:
      return { title: 'Timer' };
  }
};
