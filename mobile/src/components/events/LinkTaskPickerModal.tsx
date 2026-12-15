import React, { useMemo } from 'react';
import { Text, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet } from '@indy-kitty/ui-primitives';
import { useGetTasksQuery, useSetEventLinkedTaskMutation, type Task } from '@indy-kitty/shared';

interface LinkTaskPickerModalProps {
  visible: boolean;
  eventId: string;
  eventListId?: string;
  linkedIds: Set<string>;
  onClose: () => void;
}

const listIdOf = (task: Task) => (typeof task.list === 'string' ? task.list : task.list?._id);

/** Pick an existing open task to link to the event. Tasks on the event's own
 *  list are shown first. */
export const LinkTaskPickerModal: React.FC<LinkTaskPickerModalProps> = ({ visible, eventId, eventListId, linkedIds, onClose }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { data } = useGetTasksQuery(undefined, { skip: !visible });
  const [setLinked] = useSetEventLinkedTaskMutation();

  const candidates = useMemo(() => {
    const open = (data?.tasks ?? []).filter(
      (t) => !t.eventSchedule && !t.isTemplate && t.state !== 'done' && !linkedIds.has(t._id)
    );
    return [...open].sort((a, b) => Number(listIdOf(b) === eventListId) - Number(listIdOf(a) === eventListId));
  }, [data, linkedIds, eventListId]);

  const link = async (taskId: string) => {
    try {
      await setLinked({ id: eventId, taskId, linked: true }).unwrap();
      onClose();
    } catch (err) {
      console.error('Failed to link task:', err);
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Link a task" bottomInset={insets.bottom}>
      <ScrollView style={{ maxHeight: 420 }}>
        {candidates.length === 0 && (
          <Text style={{ color: theme.roles.textMuted, paddingVertical: theme.spacing.md }}>No open tasks to link.</Text>
        )}
        {candidates.map((task) => (
          <Pressable
            key={task._id}
            onPress={() => link(task._id)}
            style={{ paddingVertical: theme.spacing.md, borderBottomWidth: theme.shape.borderWidth, borderBottomColor: theme.colors.neutral[200] }}
          >
            <Text style={{ color: theme.roles.text }}>{task.title}</Text>
            {task.list && typeof task.list !== 'string' ? (
              <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>{task.list.name}</Text>
            ) : null}
          </Pressable>
        ))}
      </ScrollView>
    </BottomSheet>
  );
};
