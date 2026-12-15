import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  roundTimerCue,
  roundTimerCueText,
  roundTimerPhaseEndMs,
  roundTimerSnapshot,
  upcomingRoundTimerCues,
  type RoundTimerConfig,
  type RoundTimerSnapshot,
} from '@indy-kitty/shared';
import { fireCue, RESUME_GAP_MS } from '../utils/timerCues';
import { useTimerSession } from './useTimerSession';
import { useBackgroundAlarms } from './useBackgroundAlarms';

export type RoundTimerStatus = 'idle' | 'running' | 'paused' | 'done';

const ALARM_HORIZON_MS = 2 * 60 * 60 * 1000;
const ALARM_LIMIT = 40;
const TICK_MS = 200;

/**
 * Drives a round/interval timer from the wall clock, so the display is always
 * right after the app is backgrounded. Plays cues, keeps the screen awake and
 * hands upcoming cues to the OS while backgrounded on Android.
 */
export const useRoundTimer = (config: RoundTimerConfig) => {
  const [status, setStatus] = useState<RoundTimerStatus>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const startedAt = useRef(0);
  const pausedElapsed = useRef(0);
  const lastTickAt = useRef(0);
  const prevSnap = useRef<RoundTimerSnapshot | null>(null);
  const configRef = useRef(config);
  configRef.current = config;

  const tick = useCallback(() => {
    const now = Date.now();
    const elapsed = now - startedAt.current;
    const snap = roundTimerSnapshot(configRef.current, elapsed);
    const resumed = prevSnap.current !== null && now - lastTickAt.current > RESUME_GAP_MS;
    const cue = resumed ? null : roundTimerCue(configRef.current, prevSnap.current, snap);
    prevSnap.current = snap;
    lastTickAt.current = now;
    if (cue) fireCue(cue);
    setElapsedMs(elapsed);
    if (snap.phase === 'done') setStatus('done');
  }, []);

  useEffect(() => {
    if (status !== 'running') return;
    tick();
    const id = setInterval(tick, TICK_MS);
    return () => clearInterval(id);
  }, [status, tick]);

  useTimerSession(status === 'running');

  useBackgroundAlarms(status === 'running', () => {
    const cfg = configRef.current;
    const elapsed = Date.now() - startedAt.current;
    return upcomingRoundTimerCues(cfg, elapsed, ALARM_HORIZON_MS, ALARM_LIMIT).map((c) => ({
      at: startedAt.current + c.atMs,
      cue: c.cue,
      ...roundTimerCueText(cfg, c),
    }));
  });

  const start = useCallback(() => {
    startedAt.current = Date.now();
    lastTickAt.current = startedAt.current;
    prevSnap.current = null;
    setElapsedMs(0);
    setStatus('running');
  }, []);

  const pause = useCallback(() => {
    pausedElapsed.current = Date.now() - startedAt.current;
    setElapsedMs(pausedElapsed.current);
    setStatus('paused');
  }, []);

  const resume = useCallback(() => {
    startedAt.current = Date.now() - pausedElapsed.current;
    lastTickAt.current = Date.now();
    setStatus('running');
  }, []);

  const reset = useCallback(() => {
    prevSnap.current = null;
    setElapsedMs(0);
    setStatus('idle');
  }, []);

  /** Jump to the end of the current phase (skip rest / end a round early). */
  const skipPhase = useCallback(() => {
    if (status === 'paused') {
      pausedElapsed.current = roundTimerPhaseEndMs(configRef.current, pausedElapsed.current) + 1;
      setElapsedMs(pausedElapsed.current);
      return;
    }
    const elapsed = Date.now() - startedAt.current;
    startedAt.current -= roundTimerPhaseEndMs(configRef.current, elapsed) - elapsed + 1;
    lastTickAt.current = Date.now();
    tick();
  }, [status, tick]);

  const snapshot = useMemo(() => roundTimerSnapshot(config, elapsedMs), [config, elapsedMs]);

  return { status, snapshot, elapsedMs, start, pause, resume, reset, skipPhase };
};
