import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

/** Messages guests left with their RSVP, one per party. */
export const PartyNotes: React.FC<{ notes: { party: string; note: string }[] }> = ({ notes }) => {
  const theme = useTheme();
  if (notes.length === 0) return null;
  return (
    <View style={{ gap: theme.spacing.sm, marginTop: theme.spacing.sm }}>
      <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
        Messages
      </Text>
      {notes.map(({ party, note }) => (
        <View
          key={party}
          style={{
            paddingVertical: theme.spacing.sm,
            paddingHorizontal: theme.spacing.md,
            borderLeftWidth: 3,
            borderLeftColor: theme.roles.accent,
            backgroundColor: theme.roles.surfaceHover,
            borderRadius: theme.borderRadius.sm,
          }}
        >
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>{note}</Text>
          {party ? <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textSubtle, marginTop: 2 }}>{party}</Text> : null}
        </View>
      ))}
    </View>
  );
};
