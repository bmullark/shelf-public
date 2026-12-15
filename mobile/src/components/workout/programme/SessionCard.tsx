import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { Task } from '@indy-kitty/shared';

interface SessionCardProps {
  session: Task;
  /** Its place in the programme, from 1. */
  number: number;
  onPress?: () => void;
  /** Controls on the right: open/delete on the programme page, reorder in the editor. */
  right?: React.ReactNode;
  /** Dimmed and struck through: removed in the editor but not saved yet. */
  removed?: boolean;
}

/** One session of a programme: its number, name, description and exercise count. */
export const SessionCard: React.FC<SessionCardProps> = ({ session, number, onPress, right, removed = false }) => {
  const theme = useTheme();
  const exercises = session.metadata?.workout?.totalExercises;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={{
        backgroundColor: theme.roles.bg,
        borderRadius: theme.borderRadius.lg,
        padding: theme.spacing.lg,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.roles.borderStrong,
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
        opacity: removed ? 0.5 : 1,
        ...theme.shadows.sm,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: removed ? theme.roles.surface : theme.roles.accent,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.bold,
            color: removed ? theme.roles.textMuted : theme.roles.textOnAccent,
          }}
        >
          {removed ? '–' : number}
        </Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
            marginBottom: 2,
            textDecorationLine: removed ? 'line-through' : 'none',
          }}
        >
          {session.title}
        </Text>
        {session.description ? (
          <Text numberOfLines={1} style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
            {session.description}
          </Text>
        ) : null}
        {exercises ? (
          <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, marginTop: 2 }}>
            {exercises} {exercises === 1 ? 'exercise' : 'exercises'}
          </Text>
        ) : null}
      </View>

      {right}
    </Pressable>
  );
};
