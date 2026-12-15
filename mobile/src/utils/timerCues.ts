import * as Haptics from 'expo-haptics';
import type { RoundTimerCue } from '@indy-kitty/shared';
import { playCue } from './workoutAudio';

/** Tick gap beyond which the app was asleep: resync without replaying a cue
 *  (a background alarm already rang for it). */
export const RESUME_GAP_MS = 2500;

export const fireCue = (cue: RoundTimerCue) => {
  playCue(cue);
  if (cue === 'countdown') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  else if (cue === 'warning') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  else if (cue === 'roundStart') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
};
