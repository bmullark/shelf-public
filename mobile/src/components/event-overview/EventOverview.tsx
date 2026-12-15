import React from 'react';
import { ScrollView, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { List, NoteCounts, Task } from '@indy-kitty/shared';
import { NotesSection } from '../notes';
import { QuickAddTaskModal } from '../list-detail/QuickAddTaskModal';
import { EventOverviewProvider, useEventOverview } from './EventOverviewContext';
import { EventOverviewHeader } from './EventOverviewHeader';
import { RsvpBar } from './RsvpBar';
import { EventPeopleModal } from './EventPeopleModal';
import { EventListsSection } from './EventListsSection';
import { EventTasksSection } from './EventTasksSection';
import { AddToEventSheet } from './AddToEventSheet';
import { AddPeopleSheet } from './AddPeopleSheet';
import { PersonActionsSheet } from './PersonActionsSheet';
import { NewEventListModal } from './NewEventListModal';

const EventOverviewBody: React.FC = () => {
  const theme = useTheme();
  const { event, sheet, close, navigation } = useEventOverview();
  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <EventOverviewHeader />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: theme.spacing['4xl'] }}>
        <RsvpBar />
        <NotesSection list={event} hideAdd />
        <EventListsSection />
        <EventTasksSection />
      </ScrollView>
      <AddToEventSheet />
      <AddPeopleSheet />
      <EventPeopleModal />
      <PersonActionsSheet />
      <NewEventListModal />
      <QuickAddTaskModal
        visible={sheet.kind === 'task'}
        listId={event._id}
        onClose={close}
        onMoreOptions={(title) => navigation.navigate('CreateTask', { listId: event._id, prefillTitle: title })}
      />
    </View>
  );
};

/** An event list's page: when and who (header), your reply, notes, its lists, build-up and tasks. */
export const EventOverview: React.FC<{ event: List; tasks: Task[]; noteCounts?: NoteCounts }> = ({ event, tasks, noteCounts }) => (
  <EventOverviewProvider event={event} tasks={tasks} noteCounts={noteCounts}>
    <EventOverviewBody />
  </EventOverviewProvider>
);
