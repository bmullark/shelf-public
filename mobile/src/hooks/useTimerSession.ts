import { useEffect, useRef } from 'react';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { acquireAudioKeepAlive, preloadWorkoutCues } from '../utils/workoutAudio';

let nextTag = 0;

/** Screen stays awake and (on iOS) the audio session stays alive while `running`. */
export const useTimerSession = (running: boolean) => {
  const tag = useRef(`workout-timer-${nextTag++}`).current;

  useEffect(() => {
    preloadWorkoutCues();
  }, []);

  useEffect(() => {
    if (!running) return;
    activateKeepAwakeAsync(tag).catch(() => undefined);
    const release = acquireAudioKeepAlive();
    return () => {
      deactivateKeepAwake(tag).catch(() => undefined);
      release();
    };
  }, [running, tag]);
};
