import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

interface SwapNoticeProps {
  originalTitle: string;
  onRevert: () => void;
}

/** "Swapped from X · Revert" line under a swapped exercise's header. */
export const SwapNotice: React.FC<SwapNoticeProps> = ({ originalTitle, onRevert }) => {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.md }}>
      <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, flex: 1 }}>
        Swapped from {originalTitle}
      </Text>
      <Text
        onPress={onRevert}
        style={{
          fontSize: theme.typography.fontSize.xs,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.accentText,
          paddingLeft: theme.spacing.md,
        }}
      >
        Revert
      </Text>
    </View>
  );
};
