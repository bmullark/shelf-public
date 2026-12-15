import React from 'react';
import { Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Timer, RotateCcw } from 'lucide-react-native';
import { useRestTimer } from './timer/RestTimerProvider';

interface RestControlProps {
  /** Prescribed rest for this set, in seconds. */
  restSeconds: number;
  /** Optional hint shown while resting, e.g. "next round" or "A2". */
  nextLabel?: string;
}

/**
 * Big, easy-to-hit "Start Rest" button. The countdown itself runs in the
 * session-wide `RestBar`, so it survives moving to the next exercise.
 * Used by both the standalone and superset flows.
 */
export const RestControl: React.FC<RestControlProps> = ({ restSeconds, nextLabel }) => {
  const theme = useTheme();
  const { state, start } = useRestTimer();
  const resting = state.status === 'running';
  const fg = resting ? theme.roles.text : theme.roles.textOnAccent;
  const Icon = resting ? RotateCcw : Timer;

  return (
    <Pressable
      onPress={() => start(restSeconds, nextLabel)}
      style={{
        marginTop: theme.spacing.lg,
        paddingVertical: theme.spacing.lg,
        backgroundColor: resting ? theme.roles.bg : theme.roles.accent,
        borderWidth: resting ? 1 : 0,
        borderColor: theme.roles.borderStrong,
        borderRadius: theme.borderRadius.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: theme.spacing.sm,
      }}
    >
      <Icon size={24} color={fg} />
      <Text style={{ fontSize: theme.typography.fontSize.lg, fontFamily: theme.typography.fontFamily.bold, color: fg }}>
        {resting ? `Restart Rest (${restSeconds}s)` : `Start Rest (${restSeconds}s)`}
      </Text>
    </Pressable>
  );
};
