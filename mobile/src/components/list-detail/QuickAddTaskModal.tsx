import React, { useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, Input, Modal, showDialog } from '@indy-kitty/ui-primitives';
import { useCreateTaskMutation } from '@indy-kitty/shared';

interface QuickAddTaskModalProps {
  visible: boolean;
  listId: string;
  onClose: () => void;
  /** Opens the full task form (recurrence, dates, assignees) with the typed title. */
  onMoreOptions?: (title: string) => void;
}

/** Type a title, add it to the list. Works on Android, unlike Alert.prompt. */
export const QuickAddTaskModal: React.FC<QuickAddTaskModalProps> = ({ visible, listId, onClose, onMoreOptions }) => {
  const theme = useTheme();
  const [title, setTitle] = useState('');
  const [createTask, { isLoading }] = useCreateTaskMutation();

  const close = () => {
    setTitle('');
    onClose();
  };

  const add = async () => {
    if (!title.trim()) return;
    try {
      await createTask({ title: title.trim(), list: listId }).unwrap();
      close();
    } catch (err) {
      console.error('Failed to create task:', err);
      showDialog('Error', 'Failed to create task');
    }
  };

  return (
    <Modal visible={visible} onClose={close} title="New task">
      <Input
        value={title}
        onChangeText={setTitle}
        placeholder="What needs doing?"
        autoFocus
        returnKeyType="done"
        onSubmitEditing={add}
        accessibilityLabel="Task title"
      />
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
        {onMoreOptions && (
          <Button
            variant="secondary"
            onPress={() => {
              const typed = title;
              close();
              onMoreOptions(typed);
            }}
            style={{ flex: 1 }}
          >
            More options
          </Button>
        )}
        <Button onPress={add} loading={isLoading} disabled={!title.trim()} style={{ flex: 1 }}>
          Add
        </Button>
      </View>
    </Modal>
  );
};
