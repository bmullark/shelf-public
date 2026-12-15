import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme, getListColor } from '@indy-kitty/theme';
import { CalendarDays, Clock } from 'lucide-react-native';
import { eventTimeLabel, type List } from '@indy-kitty/shared';

interface EventListCardProps {
  event: Pick<List, '_id' | 'name' | 'color' | 'allDay' | 'deadline' | 'endsAt'>;
  onPress: () => void;
  onLongPress?: () => void;
}

/** A dated event (an event list, e.g. a dinner) on the day's schedule. Matches {@link EventOccurrenceCard}. */
export const EventListCard: React.FC<EventListCardProps> = ({ event, onPress, onLongPress }) => {
  const theme = useTheme();
  const time = eventTimeLabel(event);
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={`${event.name}, ${time}`}
      style={{
        flexDirection: 'row',
        backgroundColor: theme.roles.bg,
        borderRadius: theme.borderRadius.md,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.roles.border,
        overflow: 'hidden',
      }}
    >
      <View style={{ width: 4, backgroundColor: getListColor(event.color, theme.colors) }} />
      <View style={{ flex: 1, padding: theme.spacing.md, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: theme.borderRadius.sm,
              backgroundColor: theme.roles.accentSoft,
            }}
          >
            <Clock size={12} color={theme.roles.accentText} />
            <Text style={{ fontSize: theme.typography.fontSize.xs, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.accentText }}>
              {time}
            </Text>
          </View>
        </View>
        <Text numberOfLines={1} style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          {event.name}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
          <CalendarDays size={12} color={theme.roles.textMuted} />
          <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>Event</Text>
        </View>
      </View>
    </Pressable>
  );
};
