import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import { Minus, Plus, X } from 'lucide-react-native';

interface IntentionRowProps {
  title: string;
  targetCount: number;
  /** True for quota-derived intents (shows a subtle badge). */
  fromQuota?: boolean;
  onChangeCount: (next: number) => void;
  onRemove: () => void;
}

const MIN = 0;
const MAX = 21;

/** One weekly intent: a name, a ×N stepper, and remove. */
export const IntentionRow: React.FC<IntentionRowProps> = ({ title, targetCount, fromQuota, onChangeCount, onRemove }) => {
  const theme = useTheme();

  const Stepper: React.FC<{ icon: React.ReactNode; onPress: () => void; disabled?: boolean }> = ({ icon, onPress, disabled }) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={{
        width: 32,
        height: 32,
        borderRadius: theme.borderRadius.full,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.roles.surface,
        opacity: disabled ? 0.4 : 1,
      }}
    >
      {icon}
    </Pressable>
  );

  return (
    <Card variant="outlined">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }} numberOfLines={1}>
            {title}
          </Text>
          {fromQuota && (
            <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>
              from weekly target
            </Text>
          )}
        </View>
        <Stepper
          icon={<Minus size={16} color={theme.roles.text} />}
          onPress={() => onChangeCount(Math.max(MIN, targetCount - 1))}
          disabled={targetCount <= MIN}
        />
        <Text
          style={{
            minWidth: 44,
            textAlign: 'center',
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
          }}
        >
          ×{targetCount}
        </Text>
        <Stepper
          icon={<Plus size={16} color={theme.roles.text} />}
          onPress={() => onChangeCount(Math.min(MAX, targetCount + 1))}
          disabled={targetCount >= MAX}
        />
        <Pressable onPress={onRemove} hitSlop={8} style={{ marginLeft: theme.spacing.xs }}>
          <X size={18} color={theme.roles.textMuted} />
        </Pressable>
      </View>
    </Card>
  );
};
