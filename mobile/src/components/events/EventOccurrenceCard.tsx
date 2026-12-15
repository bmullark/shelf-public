import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme, getListColor } from '@indy-kitty/theme';
import { Clock, MapPin, Repeat } from 'lucide-react-native';
import { formatTimeRange, relativeDayLabel, type EventOccurrence } from '@indy-kitty/shared';

interface EventOccurrenceCardProps {
  occurrence: EventOccurrence;
  onPress?: () => void;
  onLongPress?: () => void;
  /** Prefix the time with the day ("Wed 25 Nov · 11:00–12:00"). */
  showDay?: boolean;
  /** Trailing slot (e.g. an actions button). */
  right?: React.ReactNode;
}

const listColorOf = (occ: EventOccurrence): number | undefined =>
  occ.event.list && typeof occ.event.list !== 'string' ? occ.event.list.color : undefined;

/** A time-slotted event: coloured rail, time badge, title, list/location and
 *  prep progress. Cancelled occurrences render struck through. */
export const EventOccurrenceCard: React.FC<EventOccurrenceCardProps> = ({
  occurrence,
  onPress,
  onLongPress,
  showDay = false,
  right,
}) => {
  const theme = useTheme();
  const cancelled = occurrence.status === 'cancelled';
  const accent = getListColor(listColorOf(occurrence), theme.colors);
  const listName = occurrence.event.list && typeof occurrence.event.list !== 'string' ? occurrence.event.list.name : null;
  const location = occurrence.event.eventSchedule.location;
  const linkedCount = occurrence.linkedTasks.length;
  const time = formatTimeRange(occurrence);
  const muted = theme.roles.textMuted;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="button"
      accessibilityLabel={`${occurrence.event.title}, ${time}${cancelled ? ', cancelled' : ''}`}
      style={{
        flexDirection: 'row',
        backgroundColor: theme.roles.bg,
        borderRadius: theme.borderRadius.md,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.colors.neutral[200],
        overflow: 'hidden',
        opacity: cancelled ? 0.6 : 1,
      }}
    >
      <View style={{ width: 4, backgroundColor: accent }} />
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
              {showDay ? `${relativeDayLabel(occurrence.start)} · ${time}` : time}
            </Text>
          </View>
          {occurrence.status === 'moved' && (
            <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.colors.warningDark }}>Moved</Text>
          )}
          {cancelled && <Text style={{ fontSize: theme.typography.fontSize.xs, color: muted }}>Cancelled</Text>}
        </View>
        <Text
          numberOfLines={1}
          style={{
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
            textDecorationLine: cancelled ? 'line-through' : 'none',
          }}
        >
          {occurrence.event.title}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, flexWrap: 'wrap' }}>
          {listName && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <Repeat size={12} color={muted} />
              <Text style={{ fontSize: theme.typography.fontSize.xs, color: muted }}>{listName}</Text>
            </View>
          )}
          {location ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
              <MapPin size={12} color={muted} />
              <Text style={{ fontSize: theme.typography.fontSize.xs, color: muted }}>{location}</Text>
            </View>
          ) : null}
          {linkedCount > 0 && !cancelled && (
            <Text style={{ fontSize: theme.typography.fontSize.xs, color: muted }}>
              Prep {occurrence.prepCompletions}× · {linkedCount} linked
            </Text>
          )}
        </View>
      </View>
      {right ? <View style={{ justifyContent: 'center', paddingRight: theme.spacing.sm }}>{right}</View> : null}
    </Pressable>
  );
};
