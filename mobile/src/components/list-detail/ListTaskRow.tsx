import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Checkbox } from '@indy-kitty/ui-primitives';
import { Link2 } from 'lucide-react-native';
import { subListOf, type Task } from '@indy-kitty/shared';
import { TaskTypeIcon } from '../TaskTypeIcon';
import { SubListChip } from '../SubListChip';
import { NoteMarker } from '../notes/NoteMarker';

interface ListTaskRowProps {
  task: Task;
  completed: boolean;
  busy: boolean;
  /** Title of the event this task is linked to (prep), if any. */
  linkedEventTitle?: string;
  /** Notes the viewer can read on this item. */
  noteCount?: number;
  onToggle: () => void;
  onOpen: () => void;
}

/** One task inside a `TaskGroupCard`: checkbox (as on Today), title, effort / linked-event / notes, the list it opens, type icon. */
export const ListTaskRow: React.FC<ListTaskRowProps> = ({ task, completed, busy, linkedEventTitle, noteCount = 0, onToggle, onOpen }) => {
  const theme = useTheme();
  const subList = subListOf(task);
  const effort = task.effort != null && !completed ? `${task.effort} min` : null;
  const meta = { fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.md, paddingHorizontal: theme.spacing.md }}>
      <Checkbox checked={completed} onChange={onToggle} disabled={busy} />
      <Pressable style={{ flex: 1 }} onPress={onOpen} accessibilityRole="button" accessibilityLabel={task.title}>
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            color: completed ? theme.roles.textMuted : theme.roles.text,
            textDecorationLine: completed ? 'line-through' : 'none',
          }}
        >
          {task.title}
        </Text>
        {(effort || linkedEventTitle || noteCount > 0) && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: 2 }}>
            {effort && <Text style={meta}>{effort}</Text>}
            {linkedEventTitle && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                <Link2 size={11} color={theme.roles.accentText} />
                <Text style={{ ...meta, color: theme.roles.accentText }}>{linkedEventTitle}</Text>
              </View>
            )}
            <NoteMarker count={noteCount} />
          </View>
        )}
        {subList && <SubListChip subList={subList} />}
      </Pressable>
      <TaskTypeIcon task={task} color={theme.roles.textSubtle} />
    </View>
  );
};
