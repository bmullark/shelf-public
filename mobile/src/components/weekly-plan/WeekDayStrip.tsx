import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { DAYS_OF_WEEK } from './days';

interface WeekDayStripProps {
  activeDay: number;
  /** Day-of-week index of today if today is in the shown week, else null. */
  todayIndex: number | null;
  countByDay: Record<number, number>;
  onSelectDay: (day: number) => void;
}

export const WeekDayStrip: React.FC<WeekDayStripProps> = ({
  activeDay,
  todayIndex,
  countByDay,
  onSelectDay,
}) => {
  const theme = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: theme.spacing.xs, paddingVertical: theme.spacing.xs }}
    >
      {DAYS_OF_WEEK.map((day) => {
        const isActive = day.index === activeDay;
        const isToday = day.index === todayIndex;
        const count = countByDay[day.index] ?? 0;
        return (
          <Pressable
            key={day.index}
            onPress={() => onSelectDay(day.index)}
            style={{
              alignItems: 'center',
              minWidth: 52,
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: theme.spacing.sm,
              borderRadius: theme.borderRadius.md,
              backgroundColor: isActive ? theme.roles.accent : theme.roles.surface,
              borderWidth: isToday && !isActive ? 1 : 0,
              borderColor: theme.roles.accent,
            }}
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.medium,
                color: isActive ? theme.roles.textOnAccent : theme.roles.text,
              }}
            >
              {day.short}
            </Text>
            {count > 0 && (
              <View
                style={{
                  marginTop: 4,
                  minWidth: 18,
                  paddingHorizontal: 5,
                  paddingVertical: 1,
                  borderRadius: theme.borderRadius.full,
                  backgroundColor: isActive ? theme.roles.textOnAccent : theme.roles.accent,
                }}
              >
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.xs,
                    fontFamily: theme.typography.fontFamily.semibold,
                    textAlign: 'center',
                    color: isActive ? theme.roles.accent : theme.roles.textOnAccent,
                  }}
                >
                  {count}
                </Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
};
