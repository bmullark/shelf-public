import { Platform } from 'react-native';
import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from 'expo-av';
import type { RoundTimerCue } from '@indy-kitty/shared';

/* eslint-disable @typescript-eslint/no-var-requires */
const CUE_SOURCES: Record<RoundTimerCue, number> = {
  countdown: require('../../assets/sounds/beep.wav'),
  roundStart: require('../../assets/sounds/round_bell.wav'),
  warning: require('../../assets/sounds/warning.wav'),
  roundEnd: require('../../assets/sounds/round_end.wav'),
  finish: require('../../assets/sounds/round_end.wav'),
};
const SILENCE = require('../../assets/sounds/silence.wav');
/* eslint-enable @typescript-eslint/no-var-requires */

const sounds: Partial<Record<RoundTimerCue, Audio.Sound>> = {};
let modeSet: Promise<void> | null = null;

/**
 * Cues mix over the user's music (iOS) or briefly duck it (Android) and keep
 * playing when the app is backgrounded or the phone is on silent.
 */
export const configureWorkoutAudio = (): Promise<void> => {
  modeSet ??= Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    playsInSilentModeIOS: true,
    staysActiveInBackground: true,
    interruptionModeIOS: InterruptionModeIOS.MixWithOthers,
    interruptionModeAndroid: InterruptionModeAndroid.DuckOthers,
    shouldDuckAndroid: true,
    playThroughEarpieceAndroid: false,
  }).catch((err) => {
    modeSet = null;
    console.warn('Failed to configure workout audio', err);
  });
  return modeSet;
};

const loadCue = async (cue: RoundTimerCue): Promise<Audio.Sound> => {
  const existing = sounds[cue];
  if (existing) return existing;
  const { sound } = await Audio.Sound.createAsync(CUE_SOURCES[cue], { shouldPlay: false });
  sounds[cue] = sound;
  return sound;
};

export const preloadWorkoutCues = async (): Promise<void> => {
  await configureWorkoutAudio();
  await Promise.all((Object.keys(CUE_SOURCES) as RoundTimerCue[]).map((c) => loadCue(c).catch(() => undefined)));
};

export const playCue = async (cue: RoundTimerCue): Promise<void> => {
  try {
    await configureWorkoutAudio();
    const sound = await loadCue(cue);
    await sound.replayAsync();
  } catch (err) {
    console.warn(`Failed to play ${cue} cue`, err);
  }
};

// iOS suspends a backgrounded app unless it is playing audio, so a silent loop
// keeps the JS clock (and its cues) alive while the user is in another app.
// Android doesn't need it: JS timers pause regardless, and backgrounded cues
// are covered by scheduled alarms (see timerNotifications.ts).
let keepAliveHolders = 0;
let keepAliveSound: Audio.Sound | null = null;

const startKeepAlive = async () => {
  await configureWorkoutAudio();
  const { sound } = await Audio.Sound.createAsync(SILENCE, { shouldPlay: true, isLooping: true, volume: 0 });
  if (keepAliveHolders === 0) {
    await sound.unloadAsync();
    return;
  }
  keepAliveSound = sound;
};

/** Hold the audio session open while a timer runs; call the returned fn to release. */
export const acquireAudioKeepAlive = (): (() => void) => {
  if (Platform.OS !== 'ios') return () => undefined;
  keepAliveHolders += 1;
  if (keepAliveHolders === 1 && !keepAliveSound) startKeepAlive().catch(() => undefined);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    keepAliveHolders = Math.max(0, keepAliveHolders - 1);
    if (keepAliveHolders === 0 && keepAliveSound) {
      const s = keepAliveSound;
      keepAliveSound = null;
      s.unloadAsync().catch(() => undefined);
    }
  };
};
