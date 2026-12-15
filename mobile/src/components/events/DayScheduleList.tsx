import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { eventListsOn, isActiveOccurrence, localDayRange, useGetCalendarQuery, type EventOccurrence, type List } from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import { ListActionsSheet } from '../lists/ListActionsSheet';
import { EventListCard } from './EventListCard';
import { EventOccurrenceCard } from './EventOccurrenceCard';
import { OccurrenceActionSheet } from './OccurrenceActionSheet';
import { useOccurrences } from './useOccurrences';

/** The day's events as cards: dated events (a dinner) first, then recurring ones in
 *  time order. Tap for details; long-press for actions. Renders nothing on a free day. */
export const DayScheduleList: React.FC<{ date: Date }> = ({ date }) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { occurrences } = useOccurrences(date, 1);
  const range = useMemo(() => localDayRange(date), [date.toDateString()]); // eslint-disable-line react-hooks/exhaustive-deps
  const { data: calendar } = useGetCalendarQuery(range);
  const [acting, setActing] = useState<EventOccurrence | null>(null);
  const [actingList, setActingList] = useState<List | null>(null);

  const active = occurrences.filter(isActiveOccurrence);
  const events = eventListsOn(calendar?.lists ?? [], date);
  if (active.length === 0 && events.length === 0) return null;

  return (
    <View style={{ gap: theme.spacing.xs }}>
      {events.map((event) => (
        <EventListCard
          key={event._id}
          event={event}
          onPress={() => navigation.navigate('ListDetail', { listId: event._id })}
          onLongPress={() => setActingList(event)}
        />
      ))}
      {active.map((occ) => (
        <EventOccurrenceCard
          key={`${occ.event._id}-${occ.occurrenceDate}`}
          occurrence={occ}
          onPress={() => navigation.navigate('EventDetail', {
              eventId: occ.event._id,
              occurrence: { occurrenceDate: occ.occurrenceDate, date: occ.date, startTime: occ.startTime },
            })}
          onLongPress={() => setActing(occ)}
        />
      ))}
      <OccurrenceActionSheet
        occurrence={acting}
        onClose={() => setActing(null)}
        onOpenEvent={(eventId) => navigation.navigate('EventDetail', { eventId })}
      />
      <ListActionsSheet list={actingList} onClose={() => setActingList(null)} />
    </View>
  );
};
