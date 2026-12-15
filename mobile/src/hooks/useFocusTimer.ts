import { useCallback, useEffect, useRef, useState } from 'react';
import * as Haptics from 'expo-haptics';
import {
  DEFAULT_FOCUS_MINUTES,
  FOCUS_STEP_MINUTES,
  clampFocusMinutes,
} from '../utils/focusTimer';

type TimerStatus = 'idle' | 'running' | 'paused' | 'done';

/** Countdown anchored to a wall-clock end time, so it stays accurate if the
 *  app is backgrounded or the JS timer is throttled. */
export const useFocusTimer = (defaultMinutes = DEFAULT_FOCUS_MINUTES) => {
  const [minutes, setMinutes] = useState(clampFocusMinutes(defaultMinutes));
  const [remaining, setRemaining] = useState(minutes * 60);
  const [status, setStatus] = useState<TimerStatus>('idle');
  const endAt = useRef(0);

  useEffect(() => {
    if (status !== 'running') return;
    const id = setInterval(() => {
      const left = Math.ceil((endAt.current - Date.now()) / 1000);
      if (left <= 0) {
        setRemaining(0);
        setStatus('done');
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        setRemaining(left);
      }
    }, 250);
    return () => clearInterval(id);
  }, [status]);

  const adjust = useCallback((delta: number) => {
    setMinutes((m) => {
      const next = clampFocusMinutes(m + delta * FOCUS_STEP_MINUTES);
      setRemaining(next * 60);
      return next;
    });
  }, []);

  const start = useCallback(() => {
    endAt.current = Date.now() + remaining * 1000;
    setStatus('running');
  }, [remaining]);

  const pause = useCallback(() => {
    setRemaining(Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000)));
    setStatus('paused');
  }, []);

  const reset = useCallback(() => {
    setRemaining(minutes * 60);
    setStatus('idle');
  }, [minutes]);

  return { minutes, remaining, status, adjust, start, pause, reset };
};
