import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { SectionHeader } from '@indy-kitty/ui-primitives';
import { GuestListPanel } from '../guest-list/GuestListPanel';
import { SubListCard } from '../sub-lists';
import { useEventOverview } from './EventOverviewContext';

/** Lists inside the event: guest list panel, then shared and private (🔒) lists as collapsible cards. */
export const EventListsSection: React.FC = () => {
  const theme = useTheme();
  const { sections } = useEventOverview();
  if (sections.lists.length === 0) return null;

  const guestLists = sections.lists.filter((l) => l.list.type === 'guests');
  const others = sections.lists.filter((l) => l.list.type !== 'guests');

  return (
    <View style={{ marginBottom: theme.spacing.lg }}>
      <SectionHeader title={`Lists (${sections.lists.length})`} />
      {guestLists.map(({ list }) => (
        <GuestListPanel key={list._id} listId={list._id} />
      ))}
      {others.map(({ task, list }) => (
        <SubListCard key={task._id} list={list} isPrivate={task.isPrivate} />
      ))}
    </View>
  );
};
