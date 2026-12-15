import type { TrainerClient } from '@indy-kitty/shared';
import { attentionGroups, attentionReasons } from './attention';

const now = new Date(2026, 11, 1, 9);
const linked = { _id: 'u', name: 'Sam', email: 's@example.com' };
const client = (over: Partial<TrainerClient>): TrainerClient =>
  ({
    _id: Math.random().toString(),
    name: 'Client',
    status: 'active',
    clientUser: linked,
    invite: null,
    stats: { programmes: 1, currentProgramme: 'Block A', lastSessionAt: null, sessionsLast30Days: 0, nextAppointmentAt: null },
    ...over,
  }) as TrainerClient;
const stats = (over: Partial<NonNullable<TrainerClient['stats']>>) => ({ ...client({}).stats!, ...over });

describe('attentionReasons', () => {
  it('flags clients who stopped training or never started', () => {
    expect(attentionReasons(client({ stats: stats({ lastSessionAt: new Date(2026, 10, 20).toISOString() }) }), now)).toEqual(['inactive']);
    expect(attentionReasons(client({}), now)).toEqual(['inactive']);
    expect(attentionReasons(client({ stats: stats({ lastSessionAt: new Date(2026, 10, 29).toISOString() }) }), now)).toEqual([]);
  });

  it('flags linked clients without a current programme', () => {
    expect(attentionReasons(client({ stats: stats({ currentProgramme: null }) }), now)).toEqual(['no_programme']);
  });

  it('flags open invites and appointments today, and ignores archived clients', () => {
    const invited = client({ clientUser: null, status: 'invited', invite: { status: 'pending', sentAt: '', expiresAt: '' } });
    expect(attentionReasons(invited, now)).toEqual(['invite']);
    const appt = client({ stats: stats({ lastSessionAt: now.toISOString(), nextAppointmentAt: new Date(2026, 11, 1, 17).toISOString() }) });
    expect(attentionReasons(appt, now)).toEqual(['appointment_today']);
    expect(attentionReasons(client({ status: 'archived' }), now)).toEqual([]);
  });
});

describe('attentionGroups', () => {
  it('returns only non-empty groups, appointments first', () => {
    const groups = attentionGroups(
      [client({}), client({ stats: stats({ lastSessionAt: now.toISOString(), nextAppointmentAt: now.toISOString() }) })],
      now
    );
    expect(groups.map((g) => g.reason)).toEqual(['appointment_today', 'inactive']);
  });
});
