import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { CalendarClock, ChevronRight } from 'lucide-react-native';
import { describeEventSchedule, type Task } from '@indy-kitty/shared';

interface ListEventsSectionProps {
  events: Task[];
  /** Number of the list's tasks linked to each event, keyed by event id. */
  linkedCounts: Record<string, number>;
  onOpenEvent: (eventId: string) => void;
}

/** The list's recurring events (lessons, appointments, focus blocks) above its tasks. Added from the edit menu. */
export const ListEventsSection: React.FC<ListEventsSectionProps> = ({ events, linkedCounts, onOpenEvent }) => {
  const theme = useTheme();
  if (events.length === 0) return null;

  return (
    <View style={{ marginBottom: theme.spacing.lg, gap: theme.spacing.sm }}>
      <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.textMuted }}>
        Recurring events
      </Text>
      {events.map((event) => (
        <Pressable
          key={event._id}
          onPress={() => onOpenEvent(event._id)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.md,
            padding: theme.spacing.md,
            borderRadius: theme.borderRadius.md,
            backgroundColor: theme.roles.accentSoft,
          }}
        >
          <CalendarClock size={20} color={theme.roles.accentText} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
              {event.title}
            </Text>
            {event.eventSchedule && (
              <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>
                {describeEventSchedule(event.eventSchedule)}
                {linkedCounts[event._id] ? ` · ${linkedCounts[event._id]} linked` : ''}
              </Text>
            )}
          </View>
          <ChevronRight size={18} color={theme.roles.textMuted} />
        </Pressable>
      ))}
    </View>
  );
};
