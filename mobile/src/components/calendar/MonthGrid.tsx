import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { WEEKDAY_LABELS, type CalendarDay, type CalendarDayItems } from '@indy-kitty/shared';
import { DayCell } from './DayCell';

interface MonthGridProps {
  days: CalendarDay[];
  buckets: Record<string, CalendarDayItems>;
  onSelectDay: (day: CalendarDay) => void;
  onSelectList: (listId: string) => void;
  onSelectTask: (taskId: string) => void;
  onSelectEvent: (eventId: string) => void;
}

export const MonthGrid: React.FC<MonthGridProps> = ({
  days,
  buckets,
  onSelectDay,
  onSelectList,
  onSelectTask,
  onSelectEvent,
}) => {
  const theme = useTheme();

  return (
    <View>
      <View style={{ flexDirection: 'row' }}>
        {WEEKDAY_LABELS.map((label) => (
          <Text
            key={label}
            style={{
              width: `${100 / 7}%`,
              textAlign: 'center',
              paddingVertical: theme.spacing.xs,
              fontSize: 10,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.textSubtle,
              textTransform: 'uppercase',
            }}
          >
            {label}
          </Text>
        ))}
      </View>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {days.map((day) => (
          <DayCell
            key={day.key}
            day={day}
            items={buckets[day.key]}
            onSelectDay={onSelectDay}
            onSelectList={onSelectList}
            onSelectTask={onSelectTask}
            onSelectEvent={onSelectEvent}
          />
        ))}
      </View>
    </View>
  );
};
