import React from 'react';
import { View, Text, ScrollView, ActivityIndicator, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { Button, ScreenHeader, showDialog } from '@indy-kitty/ui-primitives';
import { Pencil, Repeat, MapPin } from 'lucide-react-native';
import { useGetEventQuery, useArchiveTaskMutation, describeEventSchedule } from '@indy-kitty/shared';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { UpcomingOccurrencesSection } from '../components/events/UpcomingOccurrencesSection';
import { LinkedTasksSection } from '../components/events/LinkedTasksSection';

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** A recurring event: its schedule, the next occurrences (cancel / move one)
 *  and the tasks linked to it. */
export const EventDetailScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const { eventId, occurrence } = useRoute<RouteProp<RootStackParamList, 'EventDetail'>>().params;
  const { data, isLoading } = useGetEventQuery(eventId);
  const [archiveTask, { isLoading: isArchiving }] = useArchiveTaskMutation();

  const event = data?.event;
  const list = event?.list && typeof event.list !== 'string' ? event.list : null;
  const muted = theme.roles.textMuted;

  const confirmDelete = () =>
    showDialog('Delete this event?', 'All future occurrences are removed. Linked tasks are kept.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await archiveTask({ id: eventId }).unwrap();
            navigation.goBack();
          } catch (err) {
            console.error('Failed to delete event:', err);
          }
        },
      },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <ScreenHeader
        title={event?.title ?? 'Event'}
        onBack={() => navigation.goBack()}
        topInset={insets.top}
        right={
          event ? (
            <Pressable onPress={() => navigation.navigate('EventForm', { eventId, occurrence })} hitSlop={8} accessibilityLabel="Edit event">
              <Pencil size={20} color={theme.roles.text} />
            </Pressable>
          ) : undefined
        }
      />
      {isLoading || !event ? (
        <ActivityIndicator style={{ marginTop: theme.spacing['3xl'] }} color={theme.roles.accentText} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.xl, paddingBottom: insets.bottom + theme.spacing['3xl'] }}>
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Repeat size={16} color={theme.roles.accentText} />
              <Text style={{ color: theme.roles.text, fontFamily: theme.typography.fontFamily.medium }}>
                {describeEventSchedule(event.eventSchedule)}
              </Text>
            </View>
            {event.eventSchedule.location ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <MapPin size={16} color={muted} />
                <Text style={{ color: muted }}>{event.eventSchedule.location}</Text>
              </View>
            ) : null}
            {list && (
              <Pressable onPress={() => navigation.navigate('ListDetail', { listId: list._id })}>
                <Text style={{ color: theme.roles.accentText }}>Part of {list.name}</Text>
              </Pressable>
            )}
            {event.description ? <Text style={{ color: muted }}>{event.description}</Text> : null}
          </View>

          <UpcomingOccurrencesSection occurrences={data.upcoming} />

          <LinkedTasksSection
            eventId={eventId}
            eventListId={list?._id}
            linkedTasks={data.linkedTasks}
            onOpenTask={(taskId) => navigation.navigate('TaskDetail', { taskId })}
          />

          <Button variant="ghost" onPress={confirmDelete} loading={isArchiving}>
            Delete event
          </Button>
        </ScrollView>
      )}
    </View>
  );
};
