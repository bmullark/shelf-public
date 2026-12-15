import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import {
  useGetListQuery,
  useGetListTemplateQuery,
  groupByRoom,
  partitionProjectTasks,
  linkedCountsByEvent,
  splitGuestListLinks,
  type Task,
} from '@indy-kitty/shared';
import { Square } from 'lucide-react-native';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { ListDetailHeader } from '../components/list-detail/ListDetailHeader';
import { ListMembersSheet } from '../components/list-detail/ListMembersSheet';
import { ListTaskRow } from '../components/list-detail/ListTaskRow';
import { ListTaskSections } from '../components/list-detail/ListTaskSections';
import { ListEventsSection } from '../components/list-detail/ListEventsSection';
import { ListEditMenu } from '../components/list-detail/ListEditMenu';
import { QuickAddTaskModal } from '../components/list-detail/QuickAddTaskModal';
import { ListAddMenu } from '../components/list-detail/ListAddMenu';
import { NotesSection, useNoteForm } from '../components/notes';
import { useTaskToggle } from '../components/list-detail/useTaskToggle';
import { GuestListPanel } from '../components/guest-list/GuestListPanel';
import { EventOverview } from '../components/event-overview/EventOverview';
import { ProjectOverview } from '../components/project-overview/ProjectOverview';
import { ListActionsSheet } from '../components/lists/ListActionsSheet';
import { CircleShareSheet } from '../components/circle/CircleShareSheet';
import { NewSubListModal, SubListsSection } from '../components/sub-lists';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'ListDetail'>;
type Overlay = 'none' | 'members' | 'editMenu' | 'addMenu' | 'addTask' | 'addList' | 'actions' | 'share';

export const ListDetailScreen = () => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const { listId } = useRoute<RouteProp<RootStackParamList, 'ListDetail'>>().params;

  const { data, isLoading } = useGetListQuery(listId);
  const { toggle, isBusy } = useTaskToggle();
  const [overlay, setOverlay] = useState<Overlay>('none');
  const { openNote } = useNoteForm();

  const tasks = useMemo(() => data?.tasks ?? [], [data]);
  const isHouseholdList = tasks.some((t) => t.listTemplateType === 'household-chores');
  const { data: templateData } = useGetListTemplateQuery('household-chores', { skip: !isHouseholdList });

  // Rows that open a guest list render as guest list panels, not tasks.
  const { rest } = useMemo(() => splitGuestListLinks(tasks), [tasks]);
  const sections = useMemo(() => partitionProjectTasks(rest), [rest]);
  const { recurring: events, open: incomplete, done: completed } = sections;
  const linkedCounts = useMemo(() => linkedCountsByEvent(tasks), [tasks]);
  const eventTitles = useMemo(() => new Map(events.map((e) => [e._id, e.title])), [events]);
  const rooms = useMemo(
    () => (isHouseholdList && templateData?.template ? groupByRoom(incomplete, templateData.template) : null),
    [isHouseholdList, templateData, incomplete]
  );

  if (isLoading) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.roles.surface, gap: 16 }]}>
        <ActivityIndicator size="large" color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>Loading list...</Text>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.roles.surface, padding: 24 }]}>
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.danger }}>Failed to load list</Text>
      </View>
    );
  }

  const { list } = data;
  if (list.type === 'event') return <EventOverview event={list} tasks={tasks} noteCounts={data.noteCounts} />;
  if (list.type === 'project') return <ProjectOverview project={list} tasks={tasks} noteCounts={data.noteCounts} />;

  const isGuestList = list.type === 'guests';
  const isEmpty = tasks.length === 0;
  const editList = () => navigation.navigate('CreateListWizard', { listId });

  const renderRow = (task: Task, isDone: boolean) => (
    <ListTaskRow
      key={task._id}
      task={task}
      completed={isDone}
      busy={isBusy(task._id)}
      linkedEventTitle={task.linkedEvent ? eventTitles.get(task.linkedEvent) : undefined}
      noteCount={data.noteCounts?.[task._id] ?? 0}
      onToggle={() => toggle(task)}
      onOpen={() => navigation.navigate('TaskDetail', { taskId: task._id })}
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <ListDetailHeader
        list={list}
        itemCount={tasks.length}
        onBack={() => navigation.goBack()}
        onMembers={() => setOverlay('members')}
        onEdit={() => setOverlay('editMenu')}
        onAdd={() => setOverlay(isGuestList ? 'addTask' : 'addMenu')}
      />

      <ListMembersSheet visible={overlay === 'members'} list={list} onClose={() => setOverlay('none')} />
      <ListEditMenu
        visible={overlay === 'editMenu'}
        onClose={() => setOverlay('none')}
        onEditList={editList}
        onAddEvent={list.type === 'hobby' ? () => navigation.navigate('EventForm', { listId, recurring: true }) : undefined}
        onArchiveOrDelete={list.isDefault ? undefined : () => setOverlay('actions')}
      />
      <ListActionsSheet
        list={overlay === 'actions' ? list : null}
        onClose={() => setOverlay('none')}
        onDone={() => navigation.goBack()}
        onShareWithCircle={() => setOverlay('share')}
      />
      <CircleShareSheet visible={overlay === 'share'} onClose={() => setOverlay('none')} initialList={{ _id: list._id, name: list.name }} />
      <ListAddMenu
        visible={overlay === 'addMenu'}
        listName={list.name}
        onClose={() => setOverlay('none')}
        onAddItem={() => setOverlay('addTask')}
        onAddNote={() => openNote({ list })}
        onAddList={() => setOverlay('addList')}
      />
      <NewSubListModal parent={list} visible={overlay === 'addList'} onClose={() => setOverlay('none')} />
      <QuickAddTaskModal
        visible={overlay === 'addTask'}
        listId={listId}
        onClose={() => setOverlay('none')}
        onMoreOptions={(title) => navigation.navigate('CreateTask', { listId, prefillTitle: title })}
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }}>
        <NotesSection list={list} hideAdd={!isGuestList} />

        {!isGuestList && (
          <ListEventsSection
            events={events}
            linkedCounts={linkedCounts}
            onOpenEvent={(eventId) => navigation.navigate('EventDetail', { eventId })}
          />
        )}
        <SubListsSection lists={sections.lists} />
        <SubListsSection title="Events" lists={sections.events} />

        {isGuestList ? (
          <GuestListPanel listId={list._id} defaultOpen />
        ) : isEmpty ? (
          <View style={[styles.centered, { padding: 24, paddingTop: 100 }]}>
            <Square size={48} color={theme.roles.textMuted} />
            <Text style={{ fontSize: theme.typography.fontSize.lg, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text, marginTop: theme.spacing.lg }}>
              No Items Yet
            </Text>
            <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted, textAlign: 'center', marginTop: theme.spacing.sm }}>
              Tap + to add items, notes or lists
            </Text>
          </View>
        ) : (
          <ListTaskSections incomplete={incomplete} completed={completed} rooms={rooms} renderRow={renderRow} />
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
