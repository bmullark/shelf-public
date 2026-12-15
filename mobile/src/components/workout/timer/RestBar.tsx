import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Timer, SkipForward } from 'lucide-react-native';
import { formatTimerClock } from '@indy-kitty/shared';
import { useRestTimer } from './RestTimerProvider';

/**
 * Compact rest countdown pinned under the workout header. The exercise below
 * stays fully usable, so the user can flip ahead to the next exercise (handy
 * mid-superset) while the rest runs.
 */
export const RestBar: React.FC = () => {
  const theme = useTheme();
  const { state, remaining, extend, skip } = useRestTimer();
  if (state.status === 'idle') return null;

  const done = state.status === 'done';
  const progress = done ? 1 : 1 - remaining / Math.max(1, state.totalSeconds);
  const urgent = !done && remaining <= 3;
  const bg = done ? theme.colors.accent.successFrom : urgent ? theme.colors.accent.energy : theme.roles.accent;
  const fg = theme.roles.textOnAccent;

  return (
    <View style={{ backgroundColor: bg }} accessibilityLiveRegion="polite">
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.sm, gap: theme.spacing.md }}>
        <Timer size={20} color={fg} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: theme.typography.fontSize.xs, color: fg, opacity: 0.9 }} numberOfLines={1}>
            {done ? 'Rest over — go!' : state.label ? `Rest · then ${state.label}` : 'Rest'}
          </Text>
          <Text style={{ fontSize: theme.typography.fontSize['2xl'], fontFamily: theme.typography.fontFamily.bold, color: fg, fontVariant: ['tabular-nums'] }}>
            {done ? '0:00' : formatTimerClock(remaining)}
          </Text>
        </View>
        {!done && (
          <Pressable
            onPress={() => extend(15)}
            hitSlop={6}
            accessibilityLabel="Add 15 seconds of rest"
            style={{ paddingVertical: theme.spacing.sm, paddingHorizontal: theme.spacing.md, borderRadius: theme.borderRadius.full, borderWidth: theme.shape.borderWidth, borderColor: fg }}
          >
            <Text style={{ color: fg, fontFamily: theme.typography.fontFamily.semibold }}>+15s</Text>
          </Pressable>
        )}
        <Pressable
          onPress={skip}
          hitSlop={6}
          accessibilityLabel={done ? 'Dismiss' : 'Skip rest'}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: theme.spacing.sm, paddingHorizontal: theme.spacing.md, borderRadius: theme.borderRadius.full, backgroundColor: theme.colors.background.glassDark }}
        >
          {!done && <SkipForward size={16} color={fg} />}
          <Text style={{ color: fg, fontFamily: theme.typography.fontFamily.semibold }}>{done ? 'OK' : 'Skip'}</Text>
        </Pressable>
      </View>
      <View style={{ height: 3, backgroundColor: theme.colors.background.glassDark }}>
        <View style={{ height: '100%', width: `${Math.min(100, progress * 100)}%`, backgroundColor: fg }} />
      </View>
    </View>
  );
};
