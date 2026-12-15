import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clampRoundTimerConfig, DEFAULT_ROUND_TIMER_CONFIG, type RoundTimerConfig } from '@indy-kitty/shared';

const STORAGE_KEY = 'round_timer_config_v1';

/** Last-used round timer settings, remembered on this device. */
export const useRoundTimerConfig = () => {
  const [config, setConfigState] = useState<RoundTimerConfig>(DEFAULT_ROUND_TIMER_CONFIG);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved) setConfigState(clampRoundTimerConfig({ ...DEFAULT_ROUND_TIMER_CONFIG, ...JSON.parse(saved) }));
      })
      .catch(() => {});
  }, []);

  const setConfig = useCallback((next: RoundTimerConfig) => {
    const clamped = clampRoundTimerConfig(next);
    setConfigState(clamped);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(clamped)).catch(() => {});
  }, []);

  return [config, setConfig] as const;
};
