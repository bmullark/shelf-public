import React from 'react';
import { View, Text, useWindowDimensions } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { formatTimerClock, type RoundTimerSnapshot } from '@indy-kitty/shared';
import { TimerRing } from './TimerRing';

interface BigTimerDisplayProps {
  snapshot: RoundTimerSnapshot;
  /** Small caps label above the clock, e.g. "ROUND 2 / 6". */
  title?: string;
  /** Shown under the clock, e.g. "Paused". */
  caption?: string;
  /** Phase colour (work/rest/count-in). */
  color: string;
}

/** Huge glanceable countdown with a progress ring — readable from across a mat. */
export const BigTimerDisplay: React.FC<BigTimerDisplayProps> = ({ snapshot, title, caption, color }) => {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const size = Math.min(width - 48, height * 0.5);
  const countIn = snapshot.phase === 'countIn';
  const progress = snapshot.phaseSeconds > 0 ? 1 - snapshot.remainingSeconds / snapshot.phaseSeconds : 1;
  const text = countIn ? String(Math.ceil(snapshot.remainingSeconds)) : formatTimerClock(snapshot.remainingSeconds);
  const fontSize = Math.round(size / (text.length > 5 ? 4.6 : text.length > 2 ? 3.4 : 2.2));

  return (
    <View style={{ alignItems: 'center' }}>
      {title && (
        <Text style={{ fontSize: theme.typography.fontSize.lg, fontFamily: theme.typography.fontFamily.bold, color, letterSpacing: 2, marginBottom: theme.spacing.md }}>
          {title}
        </Text>
      )}
      <TimerRing size={size} progress={progress} color={color} trackColor={theme.roles.border} strokeWidth={14}>
        <Text
          style={{ fontSize, lineHeight: fontSize * 1.1, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text, fontVariant: ['tabular-nums'] }}
          adjustsFontSizeToFit
          numberOfLines={1}
          accessibilityRole="timer"
        >
          {text}
        </Text>
        {caption && (
          <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted, marginTop: theme.spacing.xs }}>{caption}</Text>
        )}
      </TimerRing>
    </View>
  );
};
