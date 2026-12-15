import React from 'react';
import { Text, View } from 'react-native';
import { StickyNote } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';

/** Small "has notes" marker on an item row. */
export const NoteMarker: React.FC<{ count: number }> = ({ count }) => {
  const theme = useTheme();
  if (count <= 0) return null;
  return (
    <View
      style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}
      accessibilityLabel={count === 1 ? '1 note' : `${count} notes`}
    >
      <StickyNote size={11} color={theme.roles.textMuted} />
      <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>{count}</Text>
    </View>
  );
};
