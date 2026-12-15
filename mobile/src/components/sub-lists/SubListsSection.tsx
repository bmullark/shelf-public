import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { SectionHeader } from '@indy-kitty/ui-primitives';
import type { SubListSummary, Task } from '@indy-kitty/shared';
import { SubListCard } from './SubListCard';

interface SubListsSectionProps {
  /** "Lists" by default; "Events" for event sub-lists. Shown with the count. */
  title?: string;
  lists: { task: Pick<Task, '_id' | 'isPrivate'>; list: SubListSummary }[];
}

/** "Lists (n)", then each list inside this one as a collapsible card. Lists are added from the page's + menu. */
export const SubListsSection: React.FC<SubListsSectionProps> = ({ title = 'Lists', lists }) => {
  const theme = useTheme();
  if (lists.length === 0) return null;
  return (
    <View style={{ marginBottom: theme.spacing.lg }}>
      <SectionHeader title={`${title} (${lists.length})`} />
      {lists.map(({ task, list }) => (
        <SubListCard key={task._id} list={list} isPrivate={task.isPrivate} />
      ))}
    </View>
  );
};
