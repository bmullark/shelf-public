import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { MoreHorizontal } from 'lucide-react-native';

interface WorkoutProgressHeaderProps {
  current: number;
  total: number;
  pendingCount: number;
  isSyncing: boolean;
  onMenu: () => void;
}

export const WorkoutProgressHeader: React.FC<WorkoutProgressHeaderProps> = ({ current, total, pendingCount, isSyncing, onMenu }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const progress = (current / Math.max(1, total)) * 100;

  return (
    <View
      style={{
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.lg,
        paddingTop: insets.top + theme.spacing.lg,
        backgroundColor: theme.roles.bg,
        borderBottomWidth: theme.shape.borderWidth,
        borderBottomColor: theme.colors.neutral[200],
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.md }}>
        <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>
          {current} / {total}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
          {pendingCount > 0 && (
            <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>
              {isSyncing ? 'Syncing…' : `${pendingCount} offline`}
            </Text>
          )}
          <Pressable onPress={onMenu} hitSlop={8}>
            <MoreHorizontal size={22} color={theme.roles.textMuted} />
          </Pressable>
        </View>
      </View>
      <View style={{ height: 8, backgroundColor: theme.roles.surface, borderRadius: 4, overflow: 'hidden' }}>
        <View style={{ height: '100%', width: `${progress}%`, backgroundColor: theme.roles.accent }} />
      </View>
    </View>
  );
};
