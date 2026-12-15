jest.mock('../models/Group', () => ({ findById: jest.fn() }));
jest.mock('../models/List', () => ({ find: jest.fn() }));
jest.mock('../models/Task', () => ({ find: jest.fn() }));
jest.mock('../utils/eventService', () => ({ findUserEvents: jest.fn(), buildOccurrences: jest.fn() }));

const Group = require('../models/Group');
const List = require('../models/List');
const Task = require('../models/Task');
const { findUserEvents, buildOccurrences } = require('../utils/eventService');
const { getGroupSchedule } = require('./groupScheduleController');

/** A Mongoose-like query: chainable, and awaitable to `value`. */
const query = (value) => {
  const q = { then: (ok, fail) => Promise.resolve(value).then(ok, fail) };
  ['select', 'sort', 'populate'].forEach((m) => (q[m] = () => q));
  return q;
};
const res = () => {
  const r = {};
  r.status = jest.fn(() => r);
  r.json = jest.fn(() => r);
  return r;
};
const people = [{ _id: 'claire', name: 'Claire' }, { _id: 'mia', name: 'Mia' }];
const at = (iso) => String(Date.parse(iso));
const call = async (userId) => {
  const r = res();
  await getGroupSchedule({ params: { id: 'fam' }, userId, query: { from: '2026-12-07T00:00:00Z', to: '2026-12-13T23:59:59Z' } }, r, (e) => { throw e; });
  return r;
};

beforeEach(() => {
  jest.clearAllMocks();
  Group.findById.mockReturnValue({ populate: () => Promise.resolve({ _id: 'fam', users: people }) });
  List.find.mockReturnValue(query([{ _id: 'homework', name: 'Homework' }]));
  findUserEvents.mockResolvedValue([
    { _id: 'piano', list: { _id: 'homework' } },
    { _id: 'golf', list: { _id: 'someone-elses' } },
  ]);
  buildOccurrences.mockResolvedValue([]);
});

describe('GET /groups/:id/schedule', () => {
  it('is for group members only', async () => {
    const r = await call('stranger');
    expect(r.status).toHaveBeenCalledWith(403);
  });

  it('returns the window’s dated tasks, the routines, and only the group’s events', async () => {
    const inWeek = { _id: 't1', title: 'Maths worksheet', deadline: at('2026-12-08T17:00:00Z') };
    const nextWeek = { _id: 't2', title: 'Poster', deadline: at('2026-12-20T17:00:00Z') };
    const rota = { _id: 'r1', title: 'Empty the dishwasher', rotation: { members: people, turn: 0 } };
    Task.find.mockReturnValueOnce(query([inWeek, nextWeek])).mockReturnValueOnce(query([rota]));

    const r = await call('claire');
    const body = r.json.mock.calls[0][0];
    expect(body.members).toEqual(people);
    expect(body.tasks.map((t) => t._id)).toEqual(['t1']);
    expect(body.routines).toEqual([rota]);
    expect(buildOccurrences.mock.calls[0][3].events.map((e) => e._id)).toEqual(['piano']);
  });

  it('only looks in group lists the caller is on, and hides other people’s private tasks', async () => {
    Task.find.mockReturnValue(query([]));
    await call('mia');
    expect(List.find.mock.calls[0][0]).toMatchObject({ group: 'fam', $or: [{ owner: 'mia' }, { members: 'mia' }] });
    for (const [filter] of Task.find.mock.calls) {
      expect(filter.list).toEqual({ $in: ['homework'] });
      expect(filter.$and[0]).toEqual({ $or: [{ isPrivate: { $ne: true } }, { owner: 'mia' }] });
    }
  });
});
