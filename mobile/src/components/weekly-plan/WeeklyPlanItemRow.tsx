import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import { X } from 'lucide-react-native';

interface WeeklyPlanItemRowProps {
  title: string;
  onMove: () => void;
  onRemove: () => void;
  removing?: boolean;
}

export const WeeklyPlanItemRow: React.FC<WeeklyPlanItemRowProps> = ({
  title,
  onMove,
  onRemove,
  removing = false,
}) => {
  const theme = useTheme();

  return (
    <Card variant="outlined">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <Text
          style={{
            flex: 1,
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.medium,
            color: theme.roles.text,
          }}
          numberOfLines={1}
        >
          {title}
        </Text>
        <Pressable
          onPress={onMove}
          hitSlop={6}
          style={{
            paddingVertical: 4,
            paddingHorizontal: 10,
            borderRadius: theme.borderRadius.sm,
            backgroundColor: theme.roles.surface,
          }}
        >
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}>
            Move ▾
          </Text>
        </Pressable>
        <Pressable onPress={() => !removing && onRemove()} disabled={removing} hitSlop={8} style={{ padding: 2 }}>
          {removing ? (
            <ActivityIndicator size="small" color={theme.roles.textMuted} />
          ) : (
            <X size={16} color={theme.roles.textMuted} />
          )}
        </Pressable>
      </View>
    </Card>
  );
};
