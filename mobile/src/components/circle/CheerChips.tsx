import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { CheerChip } from '@indy-kitty/shared';

/** "👏 Sam, Alex" — who cheered something of yours. */
export const CheerChips: React.FC<{ chips?: CheerChip[]; prefix?: string }> = ({ chips, prefix }) => {
  const theme = useTheme();
  if (!chips?.length) return null;

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.xs }}>
      {prefix ? <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>{prefix}</Text> : null}
      {chips.map((chip) => (
        <View
          key={chip.emoji}
          accessibilityLabel={`${chip.emoji} from ${chip.names.join(', ')}`}
          style={{
            flexDirection: 'row',
            gap: 4,
            paddingHorizontal: theme.spacing.sm,
            paddingVertical: 2,
            borderRadius: theme.shape.radiusChip,
            backgroundColor: theme.roles.surfaceSunken,
          }}
        >
          <Text style={{ fontSize: theme.typography.fontSize.xs }}>{chip.emoji}</Text>
          <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>{chip.names.join(', ')}</Text>
        </View>
      ))}
    </View>
  );
};
