import React, { useEffect, useMemo, useRef } from 'react';
import { Modal, View, Text, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { Pause, Play, Check, X } from 'lucide-react-native';
import type { RoundTimerConfig } from '@indy-kitty/shared';
import { useRoundTimer } from '../../../hooks/useRoundTimer';
import { BigTimerDisplay } from './BigTimerDisplay';
import { TimerButton } from './TimerButton';

const COUNT_IN_SECONDS = 3;
const CLOSE_AFTER_DONE_MS = 1200;

interface TimedSetOverlayProps {
  durationSeconds: number;
  exerciseTitle: string;
  setLabel?: string;
  /** Seconds actually worked (full duration when the clock ran out). */
  onFinish: (secondsWorked: number) => void;
  onCancel: () => void;
}

/** Full-screen countdown for a timed set: 3-2-1 count-in, then a huge clock. */
export const TimedSetOverlay: React.FC<TimedSetOverlayProps> = ({ durationSeconds, exerciseTitle, setLabel, onFinish, onCancel }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const config = useMemo<RoundTimerConfig>(
    () => ({ rounds: 1, roundSeconds: durationSeconds, restSeconds: 0, countInSeconds: COUNT_IN_SECONDS, warningSeconds: durationSeconds >= 30 ? 10 : 0 }),
    [durationSeconds],
  );
  const timer = useRoundTimer(config);
  const { snapshot, status } = timer;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    timer.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (status !== 'done') return;
    const id = setTimeout(() => onFinishRef.current(durationSeconds), CLOSE_AFTER_DONE_MS);
    return () => clearTimeout(id);
  }, [status, durationSeconds]);

  const worked = snapshot.phase === 'work' ? Math.floor(snapshot.phaseSeconds - snapshot.remainingSeconds) : snapshot.phase === 'done' ? durationSeconds : 0;
  const color = snapshot.phase === 'countIn' ? theme.roles.warning : snapshot.phase === 'done' ? theme.colors.accent.successTo : theme.colors.accent.energy;
  const caption = status === 'paused' ? 'Paused' : snapshot.phase === 'countIn' ? 'Get ready' : snapshot.phase === 'done' ? 'Done!' : undefined;

  return (
    <Modal visible animationType="fade" presentationStyle="overFullScreen" transparent statusBarTranslucent onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: theme.roles.bg, paddingTop: insets.top + theme.spacing.md, paddingBottom: insets.bottom + theme.spacing.lg, paddingHorizontal: theme.spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable onPress={onCancel} hitSlop={12} accessibilityLabel="Cancel timed set">
            <X size={28} color={theme.roles.textMuted} />
          </Pressable>
          {setLabel && <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>{setLabel}</Text>}
        </View>

        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: theme.spacing.lg }}>
          <Text style={{ fontSize: theme.typography.fontSize.xl, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text, textAlign: 'center' }} numberOfLines={2}>
            {exerciseTitle}
          </Text>
          <BigTimerDisplay snapshot={snapshot} caption={caption} color={color} />
        </View>

        <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
          {status === 'paused' ? (
            <TimerButton label="Resume" variant="primary" onPress={timer.resume} icon={<Play size={22} color={theme.roles.textOnAccent} fill={theme.roles.textOnAccent} />} />
          ) : (
            <TimerButton label="Pause" onPress={timer.pause} disabled={status !== 'running'} icon={<Pause size={22} color={theme.roles.text} />} />
          )}
          <TimerButton label="Finish" variant={status === 'paused' ? 'secondary' : 'primary'} onPress={() => onFinish(worked)} icon={<Check size={22} color={status === 'paused' ? theme.roles.text : theme.roles.textOnAccent} />} />
        </View>
      </View>
    </Modal>
  );
};
