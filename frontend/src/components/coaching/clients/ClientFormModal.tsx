import { useState } from 'react';
import { useCreateTrainerClientMutation, useUpdateTrainerClientMutation, type TrainerClient } from '@indy-kitty/shared';
import { ModalShell } from '../../WorkoutBuilder/ModalShell';
import { Button } from '../../WorkoutBuilder/Button';
import { TextField } from '../../WorkoutBuilder/fields/TextField';
import { uiStyles as ui } from '../../ui';
import { InviteSentNotice } from './InviteSentNotice';
import styles from './Clients.module.css';

interface ClientFormModalProps {
  client?: TrainerClient;
  onClose: () => void;
  onSaved?: (client: TrainerClient) => void;
}

export const ClientFormModal = ({ client, onClose, onSaved }: ClientFormModalProps) => {
  const [createClient, createState] = useCreateTrainerClientMutation();
  const [updateClient, updateState] = useUpdateTrainerClientMutation();
  const [name, setName] = useState(client?.name ?? '');
  const [email, setEmail] = useState(client?.email ?? '');
  const [phone, setPhone] = useState(client?.phone ?? '');
  const [goals, setGoals] = useState(client?.goals ?? '');
  const [notes, setNotes] = useState(client?.notes ?? '');
  const [error, setError] = useState('');
  const [invited, setInvited] = useState<{ email: string; url: string | null; emailSent: boolean } | null>(null);
  const saving = createState.isLoading || updateState.isLoading;

  const handleSave = async () => {
    setError('');
    const data = { name: name.trim(), email: email.trim() || null, phone: phone.trim() || null, goals, notes };
    try {
      if (client) {
        const result = await updateClient({ clientId: client._id, data }).unwrap();
        onSaved?.(result.client);
        onClose();
        return;
      }
      const result = await createClient(data).unwrap();
      onSaved?.(result.client);
      if (!data.email) return onClose();
      setInvited({ email: data.email, url: result.inviteUrl, emailSent: result.emailSent });
    } catch (err) {
      setError((err as { data?: { error?: string } })?.data?.error ?? 'Could not save the client.');
    }
  };

  if (invited) {
    return (
      <ModalShell title="Invite sent" onClose={onClose} footer={<Button fullWidth onClick={onClose}>Done</Button>}>
        <InviteSentNotice {...invited} />
      </ModalShell>
    );
  }

  return (
    <ModalShell
      title={client ? 'Edit client' : 'Add client'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" fullWidth onClick={onClose}>
            Cancel
          </Button>
          <Button fullWidth disabled={!name.trim() || saving} onClick={handleSave}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <div className={styles.form}>
        <TextField label="Name" value={name} onChange={setName} autoFocus />
        <TextField label="Email" value={email} onChange={setEmail} optional placeholder="We'll email them an invite to the app" />
        <TextField label="Phone" value={phone} onChange={setPhone} optional />
        <TextField label="Goals" value={goals} onChange={setGoals} optional multiline placeholder="e.g. Return to running after ACL rehab" />
        <TextField label="Private notes" value={notes} onChange={setNotes} optional multiline />
        {error && <p className={ui.error}>{error}</p>}
      </div>
    </ModalShell>
  );
};
