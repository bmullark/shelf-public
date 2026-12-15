import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, Chip, Modal, showDialog } from '@indy-kitty/ui-primitives';
import { useCreateSubListMutation, type List, type SubListType } from '@indy-kitty/shared';
import { DescriptionField, TextField } from '../form';

const KINDS: { value: SubListType; label: string }[] = [
  { value: 'standard', label: 'To-do' },
  { value: 'shopping', label: 'Shopping' },
];

interface NewSubListModalProps {
  parent: List;
  visible: boolean;
  onClose: () => void;
}

/** A new list inside another (a project, a hobby, a to-do list): its kind and name. Shared like its parent. */
export const NewSubListModal: React.FC<NewSubListModalProps> = ({ parent, visible, onClose }) => {
  const theme = useTheme();
  const [createSubList, { isLoading }] = useCreateSubListMutation();
  const [kind, setKind] = useState<SubListType>('standard');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (!visible) return;
    setKind('standard');
    setName('');
    setDescription('');
  }, [visible]);

  const create = async () => {
    try {
      await createSubList({ parentId: parent._id, name: name.trim(), description: description.trim(), type: kind }).unwrap();
      onClose();
    } catch {
      showDialog('Couldn’t add the list', 'Please try again.');
    }
  };

  return (
    <Modal visible={visible} onClose={onClose} title="New list">
      <View style={{ gap: theme.spacing.md, marginBottom: theme.spacing.md }}>
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          {KINDS.map((k) => (
            <Chip key={k.value} label={k.label} selected={kind === k.value} onPress={() => setKind(k.value)} />
          ))}
        </View>
        <TextField label="Name" required value={name} onChangeText={setName} placeholder="e.g. Website" autoFocus />
        <DescriptionField value={description} onChange={setDescription} />
      </View>
      <Button onPress={create} disabled={!name.trim()} loading={isLoading} fullWidth>
        Add list
      </Button>
    </Modal>
  );
};
