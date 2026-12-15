import type { AuditLogEntry, SubscriptionStatus } from '@indy-kitty/shared';

export const SUBSCRIPTION_LABELS: Record<SubscriptionStatus, string> = {
  none: 'No plan',
  trialing: 'Trial',
  active: 'Paid',
  past_due: 'Payment overdue',
  cancelled: 'Cancelled',
};

export const subscriptionLabel = (status: SubscriptionStatus | undefined) => SUBSCRIPTION_LABELS[status ?? 'none'];

const FIELD_LABELS: Record<string, string> = {
  name: 'Name',
  email: 'Email',
  role: 'Account type',
  disabled: 'Disabled',
  subscriptionStatus: 'Payment status',
};

const show = (field: string, value: unknown) => {
  if (field === 'subscriptionStatus') return subscriptionLabel(value as SubscriptionStatus);
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  return String(value ?? '—');
};

/** "Account type: member → coach; Disabled: no → yes" for one audit entry. */
export const describeChanges = (entry: Pick<AuditLogEntry, 'changes'>) =>
  Object.entries(entry.changes)
    .map(([field, { from, to }]) => `${FIELD_LABELS[field] ?? field}: ${show(field, from)} → ${show(field, to)}`)
    .join('; ');
