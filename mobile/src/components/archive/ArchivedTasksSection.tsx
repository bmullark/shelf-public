import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, ListRow, SectionHeader } from '@indy-kitty/ui-primitives';
import { useArchiveTaskMutation, useGetTasksQuery } from '@indy-kitty/shared';

const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');

/** Archived tasks and items, newest first: restore one to its list. Same as the web Archive. */
export const ArchivedTasksSection: React.FC = () => {
  const theme = useTheme();
  const { data } = useGetTasksQuery({ archived: true });
  const [archiveTask] = useArchiveTaskMutation();
  const tasks = data?.tasks ?? [];
  if (!tasks.length) return null;
  return (
    <View style={{ marginBottom: theme.spacing.lg }}>
      <SectionHeader title="Tasks and items" />
      <View style={{ gap: theme.spacing.sm }}>
        {tasks.map((task) => (
          <ListRow
            key={task._id}
            title={task.title}
            subtitle={`${task.list && typeof task.list === 'object' ? `${task.list.name} · ` : ''}Archived ${when(task.archivedAt)}`}
            trailing={
              <Button size="small" variant="ghost" onPress={() => archiveTask({ id: task._id, archived: false })}>
                Restore
              </Button>
            }
            style={{ backgroundColor: theme.roles.surface, borderRadius: theme.shape.radiusCard }}
          />
        ))}
      </View>
    </View>
  );
};
