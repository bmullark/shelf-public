jest.mock('../models/Task', () => ({ find: jest.fn() }));
jest.mock('../models/List', () => ({ find: jest.fn() }));
jest.mock('../models/TaskCompletion', () => ({ countDocuments: jest.fn() }));

const Task = require('../models/Task');
const TaskCompletion = require('../models/TaskCompletion');
const { buildOccurrences, eventPrepForTasks } = require('./eventService');

const EVENT_ID = 'e1';
const lesson = {
  _id: EVENT_ID,
  title: 'Piano lesson',
  eventSchedule: {
    daysOfWeek: [3],
    intervalWeeks: 1,
    startTime: '11:00',
    durationMinutes: 60,
    timezone: 'Europe/Amsterdam',
    startDate: '2026-11-04',
    exceptions: [],
  },
};

// Chainable query stub: .select().sort().populate() all resolve to `rows`.
const query = (rows) => {
  const q = Promise.resolve(rows);
  q.select = () => q;
  q.sort = () => q;
  q.populate = () => q;
  return q;
};

beforeEach(() => jest.clearAllMocks());

describe('buildOccurrences', () => {
  it('attaches linked tasks and the prep count since the previous lesson', async () => {
    const practice = { _id: 't1', title: 'Practice scales', state: 'todo', linkedEvent: EVENT_ID };
    Task.find.mockReturnValue(query([practice]));
    TaskCompletion.countDocuments.mockResolvedValue(2);

    const from = Date.parse('2026-11-23T00:00:00Z');
    const to = Date.parse('2026-11-29T23:00:00Z');
    const [occ] = await buildOccurrences('u1', from, to, { events: [lesson] });

    expect(occ).toMatchObject({
      date: '2026-11-25',
      startTime: '11:00',
      status: 'scheduled',
      event: { _id: EVENT_ID, title: 'Piano lesson' },
      linkedTasks: [{ _id: 't1', title: 'Practice scales', state: 'todo' }],
      prepCompletions: 2,
    });
    const filter = TaskCompletion.countDocuments.mock.calls[0][0];
    expect(filter.completedAt.$gte.toISOString()).toBe('2026-11-18T10:00:00.000Z');
    expect(filter.completedAt.$lt.toISOString()).toBe('2026-11-25T10:00:00.000Z');
  });

  it('returns [] without querying when no occurrence falls in the window', async () => {
    const res = await buildOccurrences('u1', Date.parse('2026-01-01'), Date.parse('2026-01-02'), { events: [lesson] });
    expect(res).toEqual([]);
    expect(Task.find).not.toHaveBeenCalled();
  });
});

describe('eventPrepForTasks', () => {
  it('maps linked tasks to the next non-cancelled occurrence within a week', async () => {
    const cancelled = {
      ...lesson,
      eventSchedule: { ...lesson.eventSchedule, exceptions: [{ date: '2026-11-25', status: 'cancelled' }] },
    };
    Task.find.mockReturnValue(query([cancelled]));
    const tasks = [{ _id: 't1', linkedEvent: EVENT_ID }, { _id: 't2', linkedEvent: null }];

    const prep = await eventPrepForTasks(tasks, new Date('2026-11-23T08:00:00Z'));
    expect(prep.has('t2')).toBe(false);
    // 25 Nov is cancelled and 2 Dec is beyond the 7-day window.
    expect(prep.has('t1')).toBe(false);

    Task.find.mockReturnValue(query([lesson]));
    const prep2 = await eventPrepForTasks(tasks, new Date('2026-11-23T08:00:00Z'));
    expect(prep2.get('t1')).toEqual({
      event: { _id: EVENT_ID, title: 'Piano lesson' },
      start: '2026-11-25T10:00:00.000Z',
      daysUntil: 2,
    });
  });
});
