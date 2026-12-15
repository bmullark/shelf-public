import React from 'react';
import { View, Pressable, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { CHEER_EMOJIS, type CheerEmoji } from '@indy-kitty/shared';

interface CheerPickerProps {
  /** The emoji you already sent, if any. Tapping another changes it. */
  selected?: CheerEmoji;
  label: string;
  onCheer: (emoji: CheerEmoji) => void;
}

/** One-tap cheers: 👏 🔥 💪 ❤️ 🎉. */
export const CheerPicker: React.FC<CheerPickerProps> = ({ selected, label, onCheer }) => {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: theme.spacing.xs }}>
      {CHEER_EMOJIS.map((emoji) => {
        const on = emoji === selected;
        return (
          <Pressable
            key={emoji}
            accessibilityLabel={`${label} ${emoji}`}
            accessibilityState={{ selected: on }}
            onPress={() => onCheer(emoji)}
            hitSlop={4}
            style={{
              paddingHorizontal: theme.spacing.sm,
              paddingVertical: theme.spacing.xs,
              borderRadius: theme.shape.radiusChip,
              backgroundColor: on ? theme.roles.accentSoft : undefined,
              borderWidth: theme.shape.borderWidth,
              borderColor: on ? theme.roles.accent : theme.roles.border,
              opacity: selected && !on ? 0.5 : 1,
            }}
          >
            <Text style={{ fontSize: theme.typography.fontSize.base }}>{emoji}</Text>
          </Pressable>
        );
      })}
    </View>
  );
};
