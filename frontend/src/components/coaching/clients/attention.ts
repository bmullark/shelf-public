import type { TrainerClient } from '@indy-kitty/shared';

export type AttentionReason = 'inactive' | 'no_programme' | 'appointment_today' | 'invite';

export interface AttentionGroup {
  reason: AttentionReason;
  label: string;
  clients: TrainerClient[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const INACTIVE_DAYS = 7;

const LABELS: Record<AttentionReason, string> = {
  appointment_today: 'Appointment today',
  inactive: `No workout in ${INACTIVE_DAYS}+ days`,
  no_programme: 'No current programme',
  invite: "Haven't accepted the invite",
};

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** Why a client needs the trainer's attention today, if at all (a client can match several). */
export function attentionReasons(client: TrainerClient, now: Date = new Date()): AttentionReason[] {
  if (client.status === 'archived') return [];
  const stats = client.stats;
  const reasons: AttentionReason[] = [];
  if (stats?.nextAppointmentAt && sameDay(new Date(stats.nextAppointmentAt), now)) reasons.push('appointment_today');

  if (!client.clientUser) {
    if (client.invite && client.invite.status !== 'accepted') reasons.push('invite');
    return reasons;
  }
  if (!stats?.currentProgramme) {
    reasons.push('no_programme');
  } else {
    const last = stats.lastSessionAt ? new Date(stats.lastSessionAt).getTime() : null;
    if (last === null || now.getTime() - last >= INACTIVE_DAYS * DAY_MS) reasons.push('inactive');
  }
  return reasons;
}

/** Non-empty groups in priority order for the Clients "Needs attention" strip. */
export function attentionGroups(clients: TrainerClient[], now: Date = new Date()): AttentionGroup[] {
  const order: AttentionReason[] = ['appointment_today', 'inactive', 'no_programme', 'invite'];
  const byReason = new Map<AttentionReason, TrainerClient[]>(order.map((r) => [r, []]));
  for (const client of clients) {
    for (const reason of attentionReasons(client, now)) byReason.get(reason)!.push(client);
  }
  return order
    .map((reason) => ({ reason, label: LABELS[reason], clients: byReason.get(reason)! }))
    .filter((group) => group.clients.length > 0);
}
