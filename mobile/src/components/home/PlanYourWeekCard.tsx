import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import { ChevronRight, Sparkles } from 'lucide-react-native';

/** "Plan your week" entry card shown on Today while the week is unconfirmed. */
export const PlanYourWeekCard: React.FC<{ onPress: () => void }> = ({ onPress }) => {
  const theme = useTheme();
  return (
    <View style={{ paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.lg }}>
      <Pressable onPress={onPress}>
        <Card variant="outlined">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
            <Sparkles size={20} color={theme.roles.accentText} />
            <Text
              style={{
                flex: 1,
                fontSize: theme.typography.fontSize.base,
                fontFamily: theme.typography.fontFamily.medium,
                color: theme.roles.text,
              }}
            >
              Plan your week
            </Text>
            <ChevronRight size={20} color={theme.roles.textMuted} />
          </View>
        </Card>
      </Pressable>
    </View>
  );
};
