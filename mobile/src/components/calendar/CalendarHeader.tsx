import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { MONTH_LABELS } from '@indy-kitty/shared';

interface CalendarHeaderProps {
  year: number;
  month: number; // 0-indexed
  onStep: (delta: number) => void;
  onToday: () => void;
}

export const CalendarHeader: React.FC<CalendarHeaderProps> = ({ year, month, onStep, onToday }) => {
  const theme = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: theme.spacing.md,
      }}
    >
      <Text
        style={{
          fontSize: theme.typography.fontSize.xl,
          fontFamily: theme.typography.fontFamily.bold,
          color: theme.roles.text,
        }}
      >
        {MONTH_LABELS[month]} {year}
      </Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
        <Pressable
          onPress={() => onStep(-1)}
          style={{ padding: theme.spacing.xs }}
          hitSlop={8}
        >
          <ChevronLeft size={22} color={theme.roles.textMuted} />
        </Pressable>
        <Pressable
          onPress={onToday}
          style={{
            paddingVertical: theme.spacing.xs,
            paddingHorizontal: theme.spacing.md,
            borderRadius: theme.borderRadius.full,
            borderWidth: theme.shape.borderWidth,
            borderColor: theme.roles.borderStrong,
          }}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.textMuted,
            }}
          >
            Today
          </Text>
        </Pressable>
        <Pressable
          onPress={() => onStep(1)}
          style={{ padding: theme.spacing.xs }}
          hitSlop={8}
        >
          <ChevronRight size={22} color={theme.roles.textMuted} />
        </Pressable>
      </View>
    </View>
  );
};
