import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { RoundTimerCue } from '@indy-kitty/shared';

export const TIMER_NOTIFICATION_TYPE = 'workout_timer';

export interface TimerAlarm {
  /** Wall-clock time (epoch ms) the alarm should ring. */
  at: number;
  cue: RoundTimerCue;
  title: string;
  body?: string;
}

const CHANNELS: Record<RoundTimerCue, { id: string; name: string; sound: string }> = {
  roundStart: { id: 'timer-round-start', name: 'Timer: round start', sound: 'round_bell.wav' },
  roundEnd: { id: 'timer-round-end', name: 'Timer: round end', sound: 'round_end.wav' },
  finish: { id: 'timer-round-end', name: 'Timer: round end', sound: 'round_end.wav' },
  warning: { id: 'timer-warning', name: 'Timer: round warning', sound: 'warning.wav' },
  countdown: { id: 'timer-countdown', name: 'Timer: countdown', sound: 'beep.wav' },
};

let channelsReady: Promise<void> | null = null;

const ensureChannels = (): Promise<void> => {
  channelsReady ??= Promise.all(
    Object.values(CHANNELS).map((c) =>
      Notifications.setNotificationChannelAsync(c.id, {
        name: c.name,
        importance: Notifications.AndroidImportance.HIGH,
        sound: c.sound,
        vibrationPattern: [0, 300, 150, 300],
        audioAttributes: {
          usage: Notifications.AndroidAudioUsage.ALARM,
          contentType: Notifications.AndroidAudioContentType.SONIFICATION,
        },
      }),
    ),
  ).then(() => undefined);
  return channelsReady;
};

/**
 * Android only: JS timers stop while the app is backgrounded, so the next cues
 * are handed to the OS as alarm-channel notifications. They ring over other
 * media and are cancelled as soon as the app is foregrounded again.
 * Returns the scheduled ids.
 */
export const scheduleTimerAlarms = async (alarms: TimerAlarm[]): Promise<string[]> => {
  if (Platform.OS !== 'android' || alarms.length === 0) return [];
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return [];
    await ensureChannels();
    const now = Date.now();
    const ids = await Promise.all(
      alarms
        .filter((a) => a.at > now)
        .map((a) =>
          Notifications.scheduleNotificationAsync({
            content: {
              title: a.title,
              body: a.body,
              sound: CHANNELS[a.cue].sound,
              data: { type: TIMER_NOTIFICATION_TYPE },
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date: new Date(a.at),
              channelId: CHANNELS[a.cue].id,
            },
          }),
        ),
    );
    return ids;
  } catch (err) {
    console.warn('Failed to schedule timer alarms', err);
    return [];
  }
};

export const cancelTimerAlarms = async (ids: string[]): Promise<void> => {
  await Promise.all(
    ids.flatMap((id) => [
      Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined),
      Notifications.dismissNotificationAsync(id).catch(() => undefined),
    ]),
  );
};
