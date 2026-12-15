import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { X } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { Checkbox, SectionHeader, showDialog } from '@indy-kitty/ui-primitives';
import { useCreateEventLinkedTaskMutation, useSetEventLinkedTaskMutation, type Task } from '@indy-kitty/shared';
import { TaskGroupCard } from '../list-detail/TaskGroupCard';
import { useTaskToggle } from '../list-detail/useTaskToggle';
import { InlineAddRow } from '../sub-lists/InlineAddRow';
import { LinkTaskPickerModal } from './LinkTaskPickerModal';

interface LinkedTasksSectionProps {
  eventId: string;
  eventListId?: string;
  linkedTasks: Task[];
  onOpenTask: (taskId: string) => void;
}

/** Tasks that belong to / prep for the event (practice → lesson), in one card like a list's tasks:
 *  tick one off, open it, unlink it, add a new one inline, or link an existing task. */
export const LinkedTasksSection: React.FC<LinkedTasksSectionProps> = ({ eventId, eventListId, linkedTasks, onOpenTask }) => {
  const theme = useTheme();
  const [picking, setPicking] = useState(false);
  const [createLinked] = useCreateEventLinkedTaskMutation();
  const [setLinked] = useSetEventLinkedTaskMutation();
  const { toggle, isBusy } = useTaskToggle();

  const add = (title: string) =>
    createLinked({ id: eventId, title })
      .unwrap()
      .then(() => undefined)
      .catch((err) => {
        showDialog('Couldn’t add it', 'Please try again.');
        throw err;
      });

  const unlink = (taskId: string) =>
    setLinked({ id: eventId, taskId, linked: false }).unwrap().catch((err) => console.error('Failed to unlink task:', err));

  return (
    <View>
      <SectionHeader title={`Linked tasks (${linkedTasks.length})`} action={{ label: 'Link existing', onPress: () => setPicking(true) }} />
      <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, marginBottom: theme.spacing.sm }}>
        Prep or follow-up for this event (e.g. practice before a lesson). They are suggested in your daily and weekly plans as the event approaches.
      </Text>

      <TaskGroupCard>
        {linkedTasks.map((task) => {
          const done = task.state === 'done';
          return (
            <View key={task._id} style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, padding: theme.spacing.md }}>
              <Checkbox checked={done} onChange={() => toggle(task)} disabled={isBusy(task._id)} />
              <Pressable style={{ flex: 1 }} onPress={() => onOpenTask(task._id)} accessibilityRole="button" accessibilityLabel={task.title}>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: theme.typography.fontSize.base, color: done ? theme.roles.textMuted : theme.roles.text, textDecorationLine: done ? 'line-through' : 'none' }}
                >
                  {task.title}
                </Text>
              </Pressable>
              <Pressable onPress={() => unlink(task._id)} hitSlop={8} accessibilityLabel={`Unlink ${task.title}`}>
                <X size={16} color={theme.roles.textSubtle} />
              </Pressable>
            </View>
          );
        })}
        <View style={{ paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.xs }}>
          <InlineAddRow placeholder="Add a linked task, e.g. Practice scales" accessibilityLabel="Add linked task" onAdd={add} />
        </View>
      </TaskGroupCard>

      <LinkTaskPickerModal
        visible={picking}
        eventId={eventId}
        eventListId={eventListId}
        linkedIds={new Set(linkedTasks.map((t) => t._id))}
        onClose={() => setPicking(false)}
      />
    </View>
  );
};
