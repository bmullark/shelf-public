import { useReducer, useState } from 'react';
import { formatMoney, useCreateExpenseMutation, type Group, draftShares, expenseReducer, membersOf, newExpenseDraft, toExpenseInput } from '@indy-kitty/shared';
import { Button, Checkbox, ChipGroup, Field, Input, Modal, Select } from '../../components/ui';
import styles from './GroupDetail.module.css';

interface AddExpenseModalProps {
  group: Group;
  me: string;
  onClose: () => void;
}

const SPLITS = [
  { value: 'equal', label: 'Split equally' },
  { value: 'exact', label: 'Exact amounts' },
] as const;

/** Add a shared cost: what, how much, who paid, who shares it. Mounted only while open, so it starts fresh. */
export const AddExpenseModal = ({ group, me, onClose }: AddExpenseModalProps) => {
  const people = membersOf(group);
  const currency = group.defaultCurrency ?? 'EUR';
  const [draft, dispatch] = useReducer(expenseReducer, newExpenseDraft(me, people.map((p) => p._id)));
  const [error, setError] = useState<string | null>(null);
  const [createExpense, { isLoading }] = useCreateExpenseMutation();
  const shares = draftShares(draft, currency);

  const save = async () => {
    const result = toExpenseInput(draft, group._id, currency);
    if ('error' in result) return setError(result.error);
    try {
      await createExpense(result.input).unwrap();
      onClose();
    } catch (e) {
      setError((e as { data?: { error?: string } }).data?.error ?? 'Could not save the expense');
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Add expense"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={isLoading}>
            Add
          </Button>
        </>
      }
    >
      <form className={styles.form} onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className={styles.pair}>
          <Field label="What for">
            {(a) => <Input {...a} autoFocus value={draft.description} placeholder="Energy bill, groceries…" onChange={(e) => dispatch({ type: 'set', field: 'description', value: e.target.value })} />}
          </Field>
          <Field label={`Amount (${currency})`}>
            {(a) => <Input {...a} inputMode="decimal" value={draft.amountText} placeholder="0.00" onChange={(e) => dispatch({ type: 'set', field: 'amountText', value: e.target.value })} />}
          </Field>
        </div>
        <Field label="Paid by">
          {(a) => (
            <Select {...a} value={draft.paidBy} onChange={(e) => dispatch({ type: 'set', field: 'paidBy', value: e.target.value })}>
              {people.map((p) => (
                <option key={p._id} value={p._id}>
                  {p._id === me ? `${p.name} (you)` : p.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <ChipGroup label="How to split" options={SPLITS} value={draft.splitType} onChange={(value) => dispatch({ type: 'splitType', value })} />
        <div>
          {people.map((p) => {
            const included = draft.participants.includes(p._id);
            const share = shares[p._id];
            return (
              <div key={p._id} className={styles.shareRow}>
                <Checkbox label={p.name} checked={included} onChange={() => dispatch({ type: 'toggle', userId: p._id })} />
                {included && draft.splitType === 'exact' ? (
                  <Input aria-label={`${p.name}’s share`} inputMode="decimal" value={draft.shares[p._id] ?? ''} placeholder="0.00" onChange={(e) => dispatch({ type: 'share', userId: p._id, value: e.target.value })} />
                ) : (
                  <span className={styles.shareAmount}>{included && share ? formatMoney(share, currency) : '—'}</span>
                )}
              </div>
            );
          })}
        </div>
        {error && <p className={styles.error}>{error}</p>}
      </form>
    </Modal>
  );
};
