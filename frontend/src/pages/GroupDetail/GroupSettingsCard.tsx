import { useState } from 'react';
import { KITTY_CURRENCIES, useUpdateGroupMutation, type Group, type GroupType } from '@indy-kitty/shared';
import { Button, Card, Checkbox, ChipGroup, Field, Input, Select } from '../../components/ui';
import { GROUP_TYPE_OPTIONS } from './groupAdmin';
import styles from './GroupDetail.module.css';

/** Admin-only: name, kind, kitty currency, auto-accept. Re-keyed on save so it starts from the saved group. */
export const GroupSettingsCard = ({ group }: { group: Group }) => {
  const [name, setName] = useState(group.name);
  const [type, setType] = useState<GroupType>(group.type ?? 'friends');
  const [currency, setCurrency] = useState(group.defaultCurrency ?? 'EUR');
  const [autoAccept, setAutoAccept] = useState(!!group.autoAcceptAssignments);
  const [error, setError] = useState<string | null>(null);
  const [updateGroup, { isLoading }] = useUpdateGroupMutation();
  const currencies = KITTY_CURRENCIES.includes(currency as (typeof KITTY_CURRENCIES)[number]) ? KITTY_CURRENCIES : [currency, ...KITTY_CURRENCIES];

  const save = async () => {
    if (!name.trim()) return setError('The group needs a name');
    setError(null);
    try {
      await updateGroup({ id: group._id, data: { name: name.trim(), type, defaultCurrency: currency, autoAcceptAssignments: autoAccept } }).unwrap();
    } catch (e) {
      setError((e as { data?: { error?: string } }).data?.error ?? 'Could not save');
    }
  };

  return (
    <Card title="Group settings">
      <form className={styles.form} onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="Name">{(a) => <Input {...a} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />}</Field>
        <ChipGroup label="Kind of group" options={GROUP_TYPE_OPTIONS} value={type} onChange={setType} />
        <Field label="Kitty currency" hint="Can only change while the kitty is empty">
          {(a) => (
            <Select {...a} value={currency} onChange={(e) => setCurrency(e.target.value)}>
              {currencies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Checkbox label="Accept task assignments from this group automatically" checked={autoAccept} onChange={(e) => setAutoAccept(e.target.checked)} />
        {error && <p className={styles.error}>{error}</p>}
        <div>
          <Button type="submit" size="sm" disabled={isLoading}>
            Save
          </Button>
        </div>
      </form>
    </Card>
  );
};
