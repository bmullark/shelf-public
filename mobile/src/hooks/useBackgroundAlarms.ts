import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { cancelTimerAlarms, scheduleTimerAlarms, type TimerAlarm } from '../utils/timerNotifications';

/**
 * While `active`, hands upcoming cues to the OS as alarms when the app is
 * backgrounded (Android only — JS timers pause there) and cancels them on return.
 */
export const useBackgroundAlarms = (active: boolean, getAlarms: () => TimerAlarm[]) => {
  const getAlarmsRef = useRef(getAlarms);
  getAlarmsRef.current = getAlarms;

  useEffect(() => {
    if (!active || Platform.OS !== 'android') return;
    let ids: string[] = [];
    let mounted = true;

    const clear = () => {
      const stale = ids;
      ids = [];
      cancelTimerAlarms(stale);
    };

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        clear();
        scheduleTimerAlarms(getAlarmsRef.current()).then((scheduled) => {
          if (!mounted || AppState.currentState === 'active') cancelTimerAlarms(scheduled);
          else ids = scheduled;
        });
      } else if (state === 'active') {
        clear();
      }
    });

    return () => {
      mounted = false;
      sub.remove();
      clear();
    };
  }, [active]);
};
