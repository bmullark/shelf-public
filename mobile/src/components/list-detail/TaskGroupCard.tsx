import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

/** A section's tasks together in one surface card, rows split by hairlines (like the note and list cards). */
export const TaskGroupCard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const theme = useTheme();
  const rows = React.Children.toArray(children).filter(Boolean);
  if (rows.length === 0) return null;
  return (
    <View
      style={{
        backgroundColor: theme.roles.surface,
        borderRadius: theme.shape.radiusCard,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.roles.border,
        overflow: 'hidden',
      }}
    >
      {rows.map((row, i) => (
        <View key={i} style={i > 0 ? { borderTopWidth: theme.shape.borderWidth, borderTopColor: theme.roles.border } : undefined}>
          {row}
        </View>
      ))}
    </View>
  );
};
