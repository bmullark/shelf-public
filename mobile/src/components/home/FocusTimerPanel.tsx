import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button } from '@indy-kitty/ui-primitives';
import { Minus, Plus } from 'lucide-react-native';
import { useFocusTimer } from '../../hooks/useFocusTimer';
import { formatClock } from '../../utils/focusTimer';

/** Pomodoro-style countdown for Focus tasks. Starts on the task's own time (20 minutes if it has
 *  none); adjustable in 5-minute steps before (or after resetting) a session. */
export const FocusTimerPanel: React.FC<{ minutes?: number }> = ({ minutes: startMinutes }) => {
  const theme = useTheme();
  const { minutes, remaining, status, adjust, start, pause, reset } = useFocusTimer(startMinutes);
  const canAdjust = status === 'idle';

  const stepper = (delta: number, Icon: typeof Plus) => (
    <Pressable
      onPress={() => adjust(delta)}
      disabled={!canAdjust}
      accessibilityLabel={delta > 0 ? 'Add 5 minutes' : 'Remove 5 minutes'}
      hitSlop={8}
      style={{
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.roles.surface,
        opacity: canAdjust ? 1 : 0.4,
      }}
    >
      <Icon size={20} color={theme.roles.text} />
    </Pressable>
  );

  return (
    <View
      style={{
        alignItems: 'center',
        gap: theme.spacing.md,
        padding: theme.spacing.lg,
        marginBottom: theme.spacing.lg,
        borderRadius: theme.borderRadius.lg,
        backgroundColor: theme.roles.accent + '14',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg }}>
        {stepper(-1, Minus)}
        <Text
          accessibilityRole="timer"
          style={{
            fontSize: 48,
            fontFamily: theme.typography.fontFamily.bold,
            color: status === 'done' ? theme.roles.success : theme.roles.text,
            fontVariant: ['tabular-nums'],
          }}
        >
          {formatClock(remaining)}
        </Text>
        {stepper(1, Plus)}
      </View>
      <Text style={{ color: theme.roles.textMuted, fontSize: theme.typography.fontSize.sm }}>
        {status === 'done' ? 'Session complete' : `${minutes} min focus session`}
      </Text>
      <View style={{ flexDirection: 'row', gap: theme.spacing.md, alignSelf: 'stretch' }}>
        <View style={{ flex: 1 }}>
          {status === 'running' ? (
            <Button onPress={pause} variant="secondary" fullWidth>Pause</Button>
          ) : status === 'done' ? (
            <Button onPress={reset} fullWidth>Again</Button>
          ) : (
            <Button onPress={start} fullWidth>{status === 'paused' ? 'Resume' : 'Start'}</Button>
          )}
        </View>
        {(status === 'paused' || status === 'running') && (
          <View style={{ flex: 1 }}>
            <Button onPress={reset} variant="secondary" fullWidth>Reset</Button>
          </View>
        )}
      </View>
    </View>
  );
};
