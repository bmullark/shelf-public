import { useState } from 'react';
import { formatMoney, parseMoney, toAmountText, useCreateSettlementMutation, type Group, type LedgerPerson, membersOf } from '@indy-kitty/shared';
import { Button, Field, Input, Modal, Select } from '../../components/ui';
import styles from './GroupDetail.module.css';

export interface SettlePrefill {
  from: string;
  to: string;
  amount: number;
}

interface SettleUpModalProps {
  group: Group;
  prefill: SettlePrefill;
  onClose: () => void;
}

const PersonSelect = ({ people, value, onChange, ...a }: { id: string; people: LedgerPerson[]; value: string; onChange: (v: string) => void }) => (
  <Select {...a} value={value} onChange={(e) => onChange(e.target.value)}>
    {people.map((p) => (
      <option key={p._id} value={p._id}>
        {p.name}
      </option>
    ))}
  </Select>
);

/** Record that one member paid another back. The app never moves money itself. */
export const SettleUpModal = ({ group, prefill, onClose }: SettleUpModalProps) => {
  const people = membersOf(group);
  const currency = group.defaultCurrency ?? 'EUR';
  const [from, setFrom] = useState(prefill.from);
  const [to, setTo] = useState(prefill.to);
  const [amountText, setAmountText] = useState(toAmountText(prefill.amount, group.defaultCurrency));
  const [method, setMethod] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [createSettlement, { isLoading }] = useCreateSettlementMutation();

  const amount = parseMoney(amountText, currency);

  const save = async () => {
    if (!amount) return setError('Enter an amount');
    if (from === to) return setError('Pick two different people');
    try {
      await createSettlement({ groupId: group._id, from, to, amount, method: method.trim() || undefined }).unwrap();
      onClose();
    } catch (e) {
      setError((e as { data?: { error?: string } }).data?.error ?? 'Could not record the payment');
    }
  };

  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      title="Record a payment"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={isLoading}>
            Record {amount ? formatMoney(amount, currency) : ''}
          </Button>
        </>
      }
    >
      <form className={styles.form} onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Who paid">{(a) => <PersonSelect {...a} people={people} value={from} onChange={setFrom} />}</Field>
        <Field label="Who received it">{(a) => <PersonSelect {...a} people={people} value={to} onChange={setTo} />}</Field>
        <Field label={`Amount (${currency})`}>{(a) => <Input {...a} inputMode="decimal" value={amountText} onChange={(e) => setAmountText(e.target.value)} />}</Field>
        <Field label="How" hint="Optional: bank transfer, Tikkie, cash…">{(a) => <Input {...a} value={method} onChange={(e) => setMethod(e.target.value)} />}</Field>
        {error && <p className={styles.error}>{error}</p>}
      </form>
    </Modal>
  );
};
