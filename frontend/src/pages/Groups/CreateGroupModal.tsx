import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateGroupMutation, type GroupType } from '@indy-kitty/shared';
import { Button, ChipGroup, Field, Input, Modal } from '../../components/ui';
import { GROUP_TYPE_OPTIONS } from '../GroupDetail';
import styles from './Groups.module.css';

/** Name a group and say what kind it is; opens the new group's page to add people. */
export const CreateGroupModal = ({ onClose }: { onClose: () => void }) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<GroupType>('household');
  const [error, setError] = useState<string | null>(null);
  const [createGroup, { isLoading }] = useCreateGroupMutation();
  const navigate = useNavigate();

  const create = async () => {
    if (!name.trim()) return setError('Give the group a name');
    try {
      const { group } = await createGroup({ name: name.trim(), type }).unwrap();
      navigate(`/groups/${group._id}`);
    } catch {
      setError('Could not create the group');
    }
  };

  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      title="New group"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={create} disabled={isLoading}>
            Create
          </Button>
        </>
      }
    >
      <form className={styles.form} onSubmit={(e) => { e.preventDefault(); create(); }}>
        <Field label="Name">{(a) => <Input {...a} autoFocus value={name} maxLength={100} placeholder="Our flat, The Smiths…" onChange={(e) => setName(e.target.value)} />}</Field>
        <ChipGroup label="Kind of group" options={GROUP_TYPE_OPTIONS} value={type} onChange={setType} />
        {error && <p className={styles.error}>{error}</p>}
      </form>
    </Modal>
  );
};
