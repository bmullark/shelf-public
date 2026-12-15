import { useState } from 'react';
import {
  useUpdateAdminUserMutation,
  type AdminUserDetail,
  type SubscriptionStatus,
  type UserRole,
} from '@indy-kitty/shared';
import { Button } from '../WorkoutBuilder/Button';
import { Card, uiStyles as ui, confirmDialog } from '../ui';
import { SUBSCRIPTION_LABELS } from './format';
import styles from './Admin.module.css';

/** Edit the fields an admin may change. Every save is audit-logged server-side. */
export const AdminUserForm = ({ user }: { user: AdminUserDetail }) => {
  const [update, { isLoading }] = useUpdateAdminUserMutation();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState<UserRole>(user.role);
  const [subscriptionStatus, setSubscriptionStatus] = useState<SubscriptionStatus>(user.subscription?.status ?? 'none');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const save = async (extra: { disabled?: boolean } = {}) => {
    setMessage(null);
    try {
      await update({ userId: user._id, data: { name, email, role, subscriptionStatus, ...extra } }).unwrap();
      setMessage({ ok: true, text: 'Saved.' });
    } catch (err) {
      setMessage({ ok: false, text: (err as { data?: { error?: string } })?.data?.error ?? 'Could not save.' });
    }
  };

  const toggleDisabled = async () => {
    const disable = !user.disabledAt;
    const ok = await confirmDialog(
      disable
        ? { title: `Disable ${user.name}?`, message: 'They’re signed out everywhere and can’t sign in until re-enabled.', confirmLabel: 'Disable', destructive: true }
        : { title: `Re-enable ${user.name}?`, confirmLabel: 'Re-enable' }
    );
    if (ok) save({ disabled: disable });
  };

  return (
    <Card title="Account">
      <div className={styles.form}>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Account type
          <select value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
            <option value="member">Member</option>
            <option value="coach">Coach</option>
          </select>
        </label>
        <label>
          Payment status
          <select value={subscriptionStatus} onChange={(e) => setSubscriptionStatus(e.target.value as SubscriptionStatus)}>
            {Object.entries(SUBSCRIPTION_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className={styles.row}>
          <Button disabled={isLoading} onClick={() => save()}>
            {isLoading ? 'Saving…' : 'Save changes'}
          </Button>
          <Button variant="secondary" disabled={isLoading} onClick={toggleDisabled}>
            {user.disabledAt ? 'Re-enable account' : 'Disable account'}
          </Button>
        </div>
        {message && <p className={message.ok ? ui.muted : ui.error}>{message.text}</p>}
      </div>
    </Card>
  );
};
