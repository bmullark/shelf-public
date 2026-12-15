import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { fireCue, RESUME_GAP_MS } from '../../../utils/timerCues';
import { useTimerSession } from '../../../hooks/useTimerSession';
import { useBackgroundAlarms } from '../../../hooks/useBackgroundAlarms';
import {
  initialRestTimerState,
  restRemainingSeconds,
  restTimerReducer,
  type RestTimerState,
} from './restTimerReducer';

const DONE_BANNER_MS = 3000;

interface RestTimerContextValue {
  state: RestTimerState;
  remaining: number;
  start: (seconds: number, label?: string) => void;
  extend: (seconds: number) => void;
  skip: () => void;
}

const RestTimerContext = createContext<RestTimerContextValue | null>(null);

/**
 * Session-wide rest countdown. Lives above the exercise views so the rest keeps
 * running (in the header bar) while the user moves on to the next exercise.
 */
export const RestTimerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(restTimerReducer, initialRestTimerState);
  const [now, setNow] = useState(Date.now());
  const lastWhole = useRef<number | null>(null);
  const lastTickAt = useRef(0);
  const running = state.status === 'running';

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const t = Date.now();
      const resumed = t - lastTickAt.current > RESUME_GAP_MS;
      lastTickAt.current = t;
      setNow(t);
      const left = restRemainingSeconds(state, t);
      if (left <= 0) {
        if (!resumed) fireCue('roundStart');
        dispatch({ type: 'finish' });
        return;
      }
      if (!resumed && left <= 3 && left !== lastWhole.current) fireCue('countdown');
      lastWhole.current = left;
    };
    lastTickAt.current = Date.now();
    tick();
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [running, state]);

  useEffect(() => {
    if (state.status !== 'done') return;
    const id = setTimeout(() => dispatch({ type: 'clear' }), DONE_BANNER_MS);
    return () => clearTimeout(id);
  }, [state.status]);

  useTimerSession(running);

  useBackgroundAlarms(running, () =>
    state.status === 'running'
      ? [{ at: state.endAt, cue: 'roundStart', title: 'Rest over', body: state.label ? `Up next: ${state.label}` : 'Time for your next set' }]
      : [],
  );

  const start = useCallback((seconds: number, label?: string) => {
    lastWhole.current = null;
    dispatch({ type: 'start', seconds, label, now: Date.now() });
  }, []);
  const extend = useCallback((seconds: number) => dispatch({ type: 'extend', seconds, now: Date.now() }), []);
  const skip = useCallback(() => dispatch({ type: 'clear' }), []);

  const value = useMemo(
    () => ({ state, remaining: restRemainingSeconds(state, now), start, extend, skip }),
    [state, now, start, extend, skip],
  );

  return <RestTimerContext.Provider value={value}>{children}</RestTimerContext.Provider>;
};

export const useRestTimer = (): RestTimerContextValue => {
  const ctx = useContext(RestTimerContext);
  if (!ctx) throw new Error('useRestTimer must be used inside RestTimerProvider');
  return ctx;
};
