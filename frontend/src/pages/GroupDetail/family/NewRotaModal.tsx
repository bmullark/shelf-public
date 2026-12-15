import { useState } from 'react';
import { useCreateTaskMutation, type LedgerPerson, type List, type RecurrenceType } from '@indy-kitty/shared';
import { Button, Chip, Field, Input, Modal, Select } from '../../../components/ui';
import styles from './family.module.css';

interface Props {
  members: LedgerPerson[];
  lists: Pick<List, '_id' | 'name'>[];
  me: string;
  onClose: () => void;
}

const EVERY: { value: RecurrenceType; label: string }[] = [
  { value: 'daily', label: 'Every day' },
  { value: 'weekly', label: 'Every week' },
  { value: 'bi-weekly', label: 'Every two weeks' },
  { value: 'monthly', label: 'Every month' },
];

/** A chore that takes turns: pick the people in the order they go. */
export const NewRotaModal = ({ members, lists, me, onClose }: Props) => {
  const [title, setTitle] = useState('');
  const [list, setList] = useState(lists[0]?._id ?? '');
  const [every, setEvery] = useState<RecurrenceType>('weekly');
  const [order, setOrder] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [createTask, { isLoading }] = useCreateTaskMutation();

  const toggle = (id: string) => setOrder((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
  const nameOf = (id: string) => (id === me ? 'You' : members.find((m) => m._id === id)?.name.split(' ')[0] ?? '');

  const save = async () => {
    if (!title.trim()) return setError('Say what the chore is');
    if (!list) return setError('Pick a list for it');
    if (order.length < 2) return setError('Pick at least two people');
    try {
      await createTask({ title: title.trim(), list, recurrence: every, rotation: { members: order, turn: 0 } }).unwrap();
      onClose();
    } catch (e) {
      setError((e as { data?: { error?: string } }).data?.error ?? 'Could not create the rota');
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="New rota"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={isLoading}>
            Create rota
          </Button>
        </>
      }
    >
      <form className={styles.form} onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Chore">{(a) => <Input {...a} autoFocus value={title} placeholder="Empty the dishwasher" onChange={(e) => setTitle(e.target.value)} />}</Field>
        <Field label="List" hint="Everyone on the rota must be on this list.">
          {(a) => (
            <Select {...a} value={list} onChange={(e) => setList(e.target.value)}>
              {lists.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="How often">
          {(a) => (
            <Select {...a} value={every ?? 'weekly'} onChange={(e) => setEvery(e.target.value as RecurrenceType)}>
              {EVERY.map((o) => (
                <option key={o.value} value={o.value ?? ''}>
                  {o.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <div>
          <p className={styles.order}>Who takes turns, in order (tap to add)</p>
          <div className={styles.people}>
            {members.map((m) => (
              <Chip key={m._id} selected={order.includes(m._id)} onClick={() => toggle(m._id)}>
                {order.includes(m._id) ? `${order.indexOf(m._id) + 1}. ` : ''}
                {nameOf(m._id)}
              </Chip>
            ))}
          </div>
          {order.length > 1 && <p className={styles.order}>{order.map(nameOf).join(' → ')}, then back to the start.</p>}
        </div>
        {error && <p className={styles.error}>{error}</p>}
      </form>
    </Modal>
  );
};
