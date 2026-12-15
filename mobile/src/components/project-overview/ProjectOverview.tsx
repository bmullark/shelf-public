import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { linkedCountsByEvent, projectSummaryLabel, type List, type NoteCounts, type Task } from '@indy-kitty/shared';
import { NotesSection } from '../notes';
import { ListDetailHeader } from '../list-detail/ListDetailHeader';
import { ListMembersSheet } from '../list-detail/ListMembersSheet';
import { ListEditMenu } from '../list-detail/ListEditMenu';
import { QuickAddTaskModal } from '../list-detail/QuickAddTaskModal';
import { ListActionsSheet } from '../lists/ListActionsSheet';
import { ListEventsSection } from '../list-detail/ListEventsSection';
import { NewSubListModal, SubListsSection } from '../sub-lists';
import { ProjectOverviewProvider, useProjectOverview } from './ProjectOverviewContext';
import { AddToProjectSheet } from './AddToProjectSheet';
import { ProjectTasksSection } from './ProjectTasksSection';

const EmptyProject: React.FC = () => {
  const theme = useTheme();
  const { sections } = useProjectOverview();
  if (sections.lists.length + sections.events.length + sections.recurring.length + sections.open.length + sections.done.length > 0) return null;
  return (
    <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted, textAlign: 'center', paddingVertical: theme.spacing['3xl'] }}>
      Tap + to add a list, a task, a note or an event.
    </Text>
  );
};

const ProjectOverviewBody: React.FC = () => {
  const theme = useTheme();
  const { project, tasks, sections, sheet, open, close, navigation } = useProjectOverview();
  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <ListDetailHeader
        list={project}
        itemCount={tasks.length}
        summary={projectSummaryLabel(sections)}
        addLabel="Add to project"
        onBack={() => navigation.goBack()}
        onMembers={() => open({ kind: 'members' })}
        onEdit={() => open({ kind: 'editMenu' })}
        onAdd={() => open({ kind: 'add' })}
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: theme.spacing['4xl'] }}>
        <NotesSection list={project} hideAdd />
        <SubListsSection lists={sections.lists} />
        <SubListsSection title="Events" lists={sections.events} />
        <ListEventsSection
          events={sections.recurring}
          linkedCounts={linkedCountsByEvent(tasks)}
          onOpenEvent={(eventId) => navigation.navigate('EventDetail', { eventId })}
        />
        <ProjectTasksSection />
        <EmptyProject />
      </ScrollView>
      <AddToProjectSheet />
      <NewSubListModal parent={project} visible={sheet.kind === 'newList'} onClose={close} />
      <QuickAddTaskModal
        visible={sheet.kind === 'task'}
        listId={project._id}
        onClose={close}
        onMoreOptions={(title) => navigation.navigate('CreateTask', { listId: project._id, prefillTitle: title })}
      />
      <ListMembersSheet visible={sheet.kind === 'members'} list={project} onClose={close} />
      <ListEditMenu
        visible={sheet.kind === 'editMenu'}
        onClose={close}
        onEditList={() => navigation.navigate('CreateListWizard', { listId: project._id })}
        onArchiveOrDelete={project.isDefault ? undefined : () => open({ kind: 'actions' })}
      />
      <ListActionsSheet list={sheet.kind === 'actions' ? project : null} onClose={close} onDone={() => navigation.goBack()} />
    </View>
  );
};

/** A project's page: notes, its lists as expandable cards, its events, then tasks that stand on their own. */
export const ProjectOverview: React.FC<{ project: List; tasks: Task[]; noteCounts?: NoteCounts }> = ({ project, tasks, noteCounts }) => (
  <ProjectOverviewProvider project={project} tasks={tasks} noteCounts={noteCounts}>
    <ProjectOverviewBody />
  </ProjectOverviewProvider>
);
