import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { SectionHeader } from '@indy-kitty/ui-primitives';
import type { Task } from '@indy-kitty/shared';
import type { RoomGroup } from '@indy-kitty/shared';
import { TaskGroupCard } from './TaskGroupCard';

interface ListTaskSectionsProps {
  incomplete: Task[];
  completed: Task[];
  /** Household lists: open tasks grouped by room (+ general). */
  rooms?: { rooms: RoomGroup[]; general: Task[] } | null;
  renderRow: (task: Task, completed: boolean) => React.ReactNode;
}

/** Open tasks (one card, or a card per room for household lists) then completed. */
export const ListTaskSections: React.FC<ListTaskSectionsProps> = ({ incomplete, completed, rooms, renderRow }) => {
  const theme = useTheme();
  const section = { marginBottom: theme.spacing.lg };

  return (
    <View>
      {rooms ? (
        <>
          {rooms.rooms.map((group) => (
            <View key={group.key} style={section}>
              <SectionHeader title={`${group.icon} ${group.name} (${group.tasks.length})`} />
              <TaskGroupCard>{group.tasks.map((task) => renderRow(task, false))}</TaskGroupCard>
            </View>
          ))}
          {rooms.general.length > 0 && (
            <View style={section}>
              <SectionHeader title="General" />
              <TaskGroupCard>{rooms.general.map((task) => renderRow(task, false))}</TaskGroupCard>
            </View>
          )}
        </>
      ) : (
        incomplete.length > 0 && (
          <View style={section}>
            <SectionHeader title={`To do (${incomplete.length})`} />
            <TaskGroupCard>{incomplete.map((task) => renderRow(task, false))}</TaskGroupCard>
          </View>
        )
      )}

      {completed.length > 0 && (
        <View style={section}>
          <SectionHeader title={`Completed (${completed.length})`} />
          <TaskGroupCard>{completed.map((task) => renderRow(task, true))}</TaskGroupCard>
        </View>
      )}
    </View>
  );
};
