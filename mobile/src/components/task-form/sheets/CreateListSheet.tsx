import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, Button } from '@indy-kitty/ui-primitives';
import { TextField } from '../../form';
import { useTaskForm } from '../TaskFormContext';

/** Quick "new list" from inside the task form, without leaving it. */
export const CreateListSheet: React.FC = () => {
  const theme = useTheme();
  const { showCreateListModal, newListName, isCreatingList, patch, handleCreateList } = useTaskForm();

  return (
    <BottomSheet visible={showCreateListModal} onClose={() => patch({ showCreateListModal: false })} title="New list">
      <View style={{ gap: theme.spacing.lg }}>
        <TextField label="Name" required value={newListName} onChangeText={(v) => patch({ newListName: v })} placeholder="e.g. Groceries" autoFocus />
        <Button onPress={handleCreateList} loading={isCreatingList} disabled={!newListName.trim()} fullWidth>
          Create list
        </Button>
      </View>
    </BottomSheet>
  );
};
