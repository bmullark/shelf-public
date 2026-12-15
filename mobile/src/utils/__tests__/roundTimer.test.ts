import {
  clampRoundTimerConfig,
  formatTimerClock,
  roundTimerCue,
  roundTimerCueText,
  roundTimerPhaseEndMs,
  roundTimerSnapshot,
  roundTimerTotalSeconds,
  upcomingRoundTimerCues,
  type RoundTimerConfig,
} from '@indy-kitty/shared';

const cfg: RoundTimerConfig = { rounds: 3, roundSeconds: 60, restSeconds: 20, countInSeconds: 10, warningSeconds: 10 };
const at = (s: number, c = cfg) => roundTimerSnapshot(c, s * 1000);

describe('roundTimerSnapshot', () => {
  it('walks count-in → work → rest → … → done', () => {
    expect(at(0)).toMatchObject({ phase: 'countIn', round: 1, remainingSeconds: 10 });
    expect(at(10)).toMatchObject({ phase: 'work', round: 1, remainingSeconds: 60 });
    expect(at(69.5)).toMatchObject({ phase: 'work', round: 1, remainingSeconds: 0.5 });
    expect(at(70)).toMatchObject({ phase: 'rest', round: 1, remainingSeconds: 20 });
    expect(at(90)).toMatchObject({ phase: 'work', round: 2 });
    expect(at(170)).toMatchObject({ phase: 'work', round: 3, remainingSeconds: 60 });
    expect(at(229)).toMatchObject({ phase: 'work', round: 3 });
    expect(at(230)).toMatchObject({ phase: 'done', round: 3, remainingSeconds: 0 });
  });

  it('has no rest after the final round', () => {
    expect(at(231).phase).toBe('done');
  });

  it('runs forever when rounds is null', () => {
    const c = { ...cfg, rounds: null };
    expect(at(10 + 80 * 100 + 5, c)).toMatchObject({ phase: 'work', round: 101 });
  });

  it('skips the count-in when it is 0 and handles zero rest', () => {
    const c = { ...cfg, countInSeconds: 0, restSeconds: 0 };
    expect(at(0, c)).toMatchObject({ phase: 'work', round: 1 });
    expect(at(60, c)).toMatchObject({ phase: 'work', round: 2 });
  });
});

describe('roundTimerCue', () => {
  const cue = (prev: number | null, next: number, c = cfg) =>
    roundTimerCue(c, prev === null ? null : at(prev, c), at(next, c));

  it('beeps the last 3 seconds of the count-in and rest, once per second', () => {
    expect(cue(null, 0)).toBeNull();
    expect(cue(6.9, 7.1)).toBe('countdown');
    expect(cue(7.1, 7.3)).toBeNull();
    expect(cue(87.9, 88.1)).toBe('countdown');
  });

  it('rings on round start, end and finish', () => {
    expect(cue(9.9, 10)).toBe('roundStart');
    expect(cue(69.9, 70)).toBe('roundEnd');
    expect(cue(89.9, 90)).toBe('roundStart');
    expect(cue(229.9, 230)).toBe('finish');
  });

  it('rings roundStart immediately when there is no count-in', () => {
    expect(cue(null, 0, { ...cfg, countInSeconds: 0 })).toBe('roundStart');
  });

  it('warns once when crossing the warning threshold', () => {
    expect(cue(59.9, 60.1)).toBe('warning');
    expect(cue(60.1, 60.3)).toBeNull();
    expect(cue(59.9, 60.1, { ...cfg, warningSeconds: 0 })).toBeNull();
  });

  it('only cues the landing phase after a long jump', () => {
    expect(cue(15, 95)).toBe('roundStart');
  });
});

describe('upcomingRoundTimerCues', () => {
  it('lists transitions after a point in time', () => {
    const cues = upcomingRoundTimerCues(cfg, 65_000, 10 * 60_000, 50);
    expect(cues.map((c) => [c.atMs / 1000, c.cue, c.round])).toEqual([
      [70, 'roundEnd', 1],
      [90, 'roundStart', 2],
      [140, 'warning', 2],
      [150, 'roundEnd', 2],
      [170, 'roundStart', 3],
      [220, 'warning', 3],
      [230, 'finish', 3],
    ]);
  });

  it('respects the horizon and limit for open-ended timers', () => {
    const c = { ...cfg, rounds: null };
    expect(upcomingRoundTimerCues(c, 0, 60 * 60_000, 40)).toHaveLength(40);
    const within = upcomingRoundTimerCues(c, 0, 100_000, 40);
    expect(within.every((x) => x.atMs <= 100_000)).toBe(true);
  });

  it('does not double up roundEnd/roundStart when there is no rest', () => {
    const cues = upcomingRoundTimerCues({ ...cfg, restSeconds: 0, warningSeconds: 0 }, 0, 10 * 60_000, 50);
    expect(cues.map((c) => c.cue)).toEqual(['roundStart', 'roundStart', 'roundStart', 'finish']);
  });
});

describe('helpers', () => {
  it('computes total duration', () => {
    expect(roundTimerTotalSeconds(cfg)).toBe(10 + 180 + 40);
    expect(roundTimerTotalSeconds({ ...cfg, rounds: null })).toBeNull();
  });

  it('finds the end of the current phase', () => {
    expect(roundTimerPhaseEndMs(cfg, 30_000)).toBe(70_000);
    expect(roundTimerPhaseEndMs(cfg, 75_000)).toBe(90_000);
  });

  it('clamps configs', () => {
    expect(clampRoundTimerConfig({ rounds: 0, roundSeconds: 10, restSeconds: -5, countInSeconds: 999, warningSeconds: 30 })).toEqual({
      rounds: 1,
      roundSeconds: 10,
      restSeconds: 0,
      countInSeconds: 60,
      warningSeconds: 9,
    });
  });

  it('formats clocks, rounding up', () => {
    expect(formatTimerClock(0)).toBe('0:00');
    expect(formatTimerClock(0.2)).toBe('0:01');
    expect(formatTimerClock(305)).toBe('5:05');
    expect(formatTimerClock(3725)).toBe('1:02:05');
  });

  it('describes cues for alarms', () => {
    expect(roundTimerCueText(cfg, { atMs: 0, cue: 'roundEnd', round: 2 })).toEqual({ title: 'Round 2 done', body: 'Rest 0:20' });
    expect(roundTimerCueText(cfg, { atMs: 0, cue: 'finish', round: 3 }).body).toBe('3 rounds complete');
  });
});
