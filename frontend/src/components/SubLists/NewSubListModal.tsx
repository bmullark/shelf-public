import { useEffect, useState } from 'react';
import { useCreateSubListMutation, type List, type SubListType } from '@indy-kitty/shared';
import { Button, ChipGroup, Field, Input, Modal } from '../ui';

const KINDS: { value: SubListType; label: string }[] = [
  { value: 'standard', label: 'To-do' },
  { value: 'shopping', label: 'Shopping' },
];

interface NewSubListModalProps {
  parent: List;
  open: boolean;
  onClose: () => void;
}

/** A new list inside another (a project, a hobby, a to-do list): its kind and name. Shared like its parent. */
export const NewSubListModal = ({ parent, open, onClose }: NewSubListModalProps) => {
  const [createSubList, { isLoading }] = useCreateSubListMutation();
  const [kind, setKind] = useState<SubListType>('standard');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setKind('standard');
    setName('');
    setError(null);
  }, [open]);

  const create = async () => {
    try {
      await createSubList({ parentId: parent._id, name: name.trim(), type: kind }).unwrap();
      onClose();
    } catch {
      setError('Couldn’t add the list. Please try again.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New list"
      size="sm"
      footer={
        <Button onClick={create} disabled={!name.trim()} loading={isLoading}>
          Add list
        </Button>
      }
    >
      <ChipGroup label="Kind" options={KINDS} value={kind} onChange={setKind} />
      <Field label="Name" error={error ?? undefined}>
        {(props) => <Input {...props} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Website" autoFocus />}
      </Field>
    </Modal>
  );
};
