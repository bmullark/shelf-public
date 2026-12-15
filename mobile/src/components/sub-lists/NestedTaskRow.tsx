import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Checkbox } from '@indy-kitty/ui-primitives';
import type { Task } from '@indy-kitty/shared';

interface NestedTaskRowProps {
  task: Task;
  busy: boolean;
  onToggle: () => void;
  onOpen: () => void;
}

/** A compact item inside an expanded list card: tick it off, or tap the title to open it. */
export const NestedTaskRow: React.FC<NestedTaskRowProps> = ({ task, busy, onToggle, onOpen }) => {
  const theme = useTheme();
  const done = task.state === 'done';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.sm }}>
      <Checkbox checked={done} onChange={onToggle} disabled={busy} size="small" />
      <Pressable style={{ flex: 1 }} onPress={onOpen} accessibilityRole="button" accessibilityLabel={task.title}>
        <Text
          numberOfLines={2}
          style={{
            fontSize: theme.typography.fontSize.sm,
            color: done ? theme.roles.textMuted : theme.roles.text,
            textDecorationLine: done ? 'line-through' : 'none',
          }}
        >
          {task.title}
        </Text>
      </Pressable>
    </View>
  );
};
