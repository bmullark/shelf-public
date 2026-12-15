import type { TrainerClient } from '@indy-kitty/shared';

const DAY_MS = 24 * 60 * 60 * 1000;

export const SESSION_STATUS = { completed: 'Completed', abandoned: 'Abandoned', in_progress: 'In progress' } as const;

/** "Today", "Yesterday", "3 days ago", or a short date for older/future values. */
export function relativeDay(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return '—';
  const date = new Date(iso);
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(date)) / DAY_MS);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days === -1) return 'Tomorrow';
  if (days > 1 && days < 7) return `${days} days ago`;
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export const formatDateTime = (value: string | number) =>
  new Date(Number.isFinite(Number(value)) ? Number(value) : value).toLocaleString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

/** Minor units → "€45.00" (Intl currency formatting). */
export const formatMoney = (minor: number | null, currency: string) =>
  minor === null ? '—' : new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(minor / 100);

/** "<input type=datetime-local>" value → ISO string in the user's local zone. */
export const localInputToIso = (value: string) => new Date(value).toISOString();

const shortDay = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** "3 Jun 2026 – 18 Nov 2026"; open-ended ranges show just the start. */
export const formatDateRange = (from: string | null, to: string | null) => {
  if (!from) return to ? `Until ${shortDay(to)}` : '';
  return to ? `${shortDay(from)} – ${shortDay(to)}` : shortDay(from);
};

/** Card badge: where the client is in the invite → accept flow. */
export function clientStatusLabel(client: Pick<TrainerClient, 'clientUser' | 'status' | 'email' | 'invite'>): string {
  if (client.status === 'archived') return 'Archived';
  if (client.clientUser) return 'Active';
  switch (client.invite?.status) {
    case 'pending':
      return 'Invite sent';
    case 'expired':
      return 'Invite expired';
    case 'declined':
      return 'Invite declined';
    case 'revoked':
      return 'Invite revoked';
    default:
      return client.email ? 'Not invited' : 'No email';
  }
}
