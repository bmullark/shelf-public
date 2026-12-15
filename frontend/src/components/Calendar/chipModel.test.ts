import type { EventOccurrence, List } from '@indy-kitty/shared';
import { listChip, occurrenceChip } from './chipModel';
import { getListColor } from '../../config/listColors';

describe('occurrenceChip', () => {
  it('renders a recurring-event occurrence as an event chip that opens the event', () => {
    const start = new Date(2026, 10, 25, 11, 0).toISOString();
    const occ = {
      occurrenceDate: '2026-11-25',
      start,
      event: { _id: 'e1', title: 'Piano lesson', list: { _id: 'l1', name: 'Piano', type: 'hobby', color: 3 } },
    } as unknown as EventOccurrence;

    expect(occurrenceChip(occ)).toEqual({
      id: 'occ-e1-2026-11-25',
      label: 'Piano lesson',
      kind: 'event',
      color: getListColor(3),
      timeLabel: '11:00',
      eventId: 'e1',
    });
  });
});

describe('listChip', () => {
  const party = {
    _id: 'l1',
    name: 'Paris weekend',
    type: 'event',
    allDay: false,
    deadline: new Date(2026, 11, 5, 8, 0).toISOString(),
    endsAt: new Date(2026, 11, 7, 18, 0).toISOString(),
  } as unknown as List;

  it('shows the start time on the first day of a multi-day event only', () => {
    expect(listChip(party, '2026-12-05').timeLabel).toMatch(/8:00/);
    expect(listChip(party, '2026-12-06').timeLabel).toBeUndefined();
  });

  it('shows no time for an all-day event', () => {
    expect(listChip({ ...party, allDay: true }, '2026-12-05').timeLabel).toBeUndefined();
  });

  it('shows the time a deadline is due by, and none when it’s due on the day', () => {
    const thesis = { ...party, type: 'project', endsAt: null, deadline: new Date(2026, 11, 5, 17, 0).toISOString() } as List;
    expect(listChip(thesis, '2026-12-05').timeLabel).toMatch(/17:00|5:00/);
    expect(listChip({ ...thesis, allDay: true }, '2026-12-05').timeLabel).toBeUndefined();
    expect(listChip({ ...thesis, deadline: new Date(2026, 11, 5).toISOString() }, '2026-12-05').timeLabel).toBeUndefined();
  });
});
