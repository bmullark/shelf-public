import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { CalendarDay, CalendarDayItems } from '@indy-kitty/shared';
import { EventChip } from './EventChip';
import { listChip, taskChip, occurrenceChip, type ChipModel } from './chipModel';

interface DayCellProps {
  day: CalendarDay;
  items?: CalendarDayItems;
  onSelectDay: (day: CalendarDay) => void;
  onSelectList: (listId: string) => void;
  onSelectTask: (taskId: string) => void;
  onSelectEvent: (eventId: string) => void;
}

const MAX_VISIBLE = 2;

export const DayCell: React.FC<DayCellProps> = ({
  day,
  items,
  onSelectDay,
  onSelectList,
  onSelectTask,
  onSelectEvent,
}) => {
  const theme = useTheme();
  const chips: ChipModel[] = [
    ...(items?.occurrences ?? []).map(occurrenceChip),
    ...(items?.lists ?? []).map((list) => listChip(list, day.key)),
    ...(items?.tasks ?? []).map(taskChip),
  ];
  const visible = chips.slice(0, MAX_VISIBLE);
  const overflow = chips.length - visible.length;

  return (
    <Pressable
      onPress={() => onSelectDay(day)}
      style={{
        width: `${100 / 7}%`,
        minHeight: 74,
        padding: 2,
        borderWidth: 0.5,
        borderColor: theme.roles.border,
        backgroundColor: day.isToday ? theme.roles.surfaceHover : theme.roles.bg,
        opacity: day.inCurrentMonth ? 1 : 0.4,
      }}
    >
      <Text
        style={{
          fontSize: 11,
          fontFamily: theme.typography.fontFamily.semibold,
          color: day.isToday ? theme.roles.accent : theme.roles.textMuted,
          marginBottom: 2,
        }}
      >
        {day.day}
      </Text>

      <View style={{ gap: 2 }}>
        {visible.map((chip) => (
          <EventChip
            key={chip.id}
            label={chip.label}
            kind={chip.kind}
            timeLabel={chip.timeLabel}
            onPress={() =>
              chip.eventId
                ? onSelectEvent(chip.eventId)
                : chip.listId
                  ? onSelectList(chip.listId)
                  : chip.taskId && onSelectTask(chip.taskId)
            }
          />
        ))}
        {overflow > 0 && (
          <Text style={{ fontSize: 9, color: theme.roles.textSubtle }}>+{overflow}</Text>
        )}
      </View>
    </Pressable>
  );
};
