import { eventTimesFromList, eventTimesToIso, type List } from '@indy-kitty/shared';

const local = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m - 1, d, h, min).toISOString();

describe('eventTimesFromList', () => {
  it('reads a saved event back as date keys and times', () => {
    const list = { deadline: local(2026, 12, 13, 19, 30), endsAt: local(2026, 12, 13, 23), allDay: false } as List;
    expect(eventTimesFromList(list)).toEqual({ deadline: '2026-12-13', endsAt: '2026-12-13', startTime: '19:30', endTime: '23:00', allDay: false });
  });

  it('defaults an undated event to an evening start', () => {
    expect(eventTimesFromList({} as List)).toEqual({ deadline: null, endsAt: null, startTime: '19:00', endTime: '', allDay: false });
  });

  it('round-trips through eventTimesToIso', () => {
    const list = { deadline: local(2026, 12, 13, 19, 30), endsAt: local(2026, 12, 14, 1), allDay: false } as List;
    expect(eventTimesToIso(eventTimesFromList(list))).toEqual({ deadline: list.deadline, endsAt: list.endsAt, allDay: false });
  });
});
