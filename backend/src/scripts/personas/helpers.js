// Shared writers for the persona seed. Dates are relative to `now`.
const Group = require('../../models/Group');
const List = require('../../models/List');
const Task = require('../../models/Task');
const User = require('../../models/User');
const { createAccount } = require('../../utils/accountSetup');
const { dayAt, dateKey } = require('../showcase/data');

const TIMEZONE = 'Europe/Amsterdam';

/** Task `deadline` / `startTime` are epoch-ms strings. */
const epoch = (date) => String(date.getTime());

const idsOf = (users) => users.map((u) => u._id);

const accepted = (...users) => ({
  assignees: idsOf(users),
  assigneeStatus: Object.fromEntries(users.map((u) => [String(u._id), 'accepted'])),
});

async function createPerson(p, password) {
  const { user } = await createAccount({ name: p.name, email: p.email, password, role: p.role }, 'web');
  user.set({ onboarding: { pending: false, completedAt: new Date(), useCases: [] }, verified_email: true, isPersona: true });
  await user.save();
  return user;
}

/** Everyone in `users` becomes a contact of everyone else. */
async function connect(users) {
  await Promise.all(
    users.map((u) =>
      User.updateOne({ _id: u._id }, { $addToSet: { contacts: { $each: idsOf(users.filter((o) => o !== u)) } } })
    )
  );
}

async function createGroup(spec, people) {
  const members = spec.members.map((k) => people[k]);
  const group = await Group.create({
    name: spec.name,
    type: spec.type,
    owner: people[spec.owner]._id,
    users: idsOf(members),
    admins: spec.admins.map((k) => people[k]._id),
    autoAcceptAssignments: true,
  });
  await User.updateMany({ _id: { $in: idsOf(members) } }, { $addToSet: { groups: group._id } });
  await connect(members);
  return { group, members };
}

/** A list owned by `owner`, shared with `members` (owner included). */
async function newList(owner, members, fields) {
  const all = [owner, ...members.filter((m) => String(m._id) !== String(owner._id))];
  const list = await List.create({ owner: owner._id, members: idsOf(all), admins: [owner._id], ...fields });
  await User.updateMany({ _id: { $in: idsOf(all) } }, { $addToSet: { lists: list._id } });
  return list;
}

const tasksOn = (list, owner, items) =>
  Task.insertMany(items.map((item, i) => ({ owner: owner._id, list: list._id, sortOrder: i, state: 'todo', ...item })));

/** A recurring event task (docs/features/recurring-events.md). `days`: 0 = Sunday … 6 = Saturday. */
const recurringEvent = (now, { title, days, time, minutes = 60, location, intervalWeeks = 1, startedDaysAgo = 56, ...rest }) => ({
  title,
  effort: minutes,
  eventSchedule: {
    daysOfWeek: days,
    intervalWeeks,
    startTime: time,
    durationMinutes: minutes,
    timezone: TIMEZONE,
    startDate: dateKey(dayAt(now, -startedDaysAgo)),
    ...(location ? { location } : {}),
  },
  ...rest,
});

/** An `event` list with attendance replies (docs/features/events.md). */
async function eventList(owner, guests, fields, replies = {}) {
  const declined = new Set(Object.entries(replies).filter(([, s]) => s === 'declined').map(([id]) => id));
  const list = await newList(owner, guests.filter((g) => !declined.has(String(g._id))), { type: 'event', ...fields });
  list.attendance = [owner, ...guests.filter((g) => g !== owner)].map((u) => ({
    user: u._id,
    status: u === owner ? 'going' : replies[String(u._id)] ?? 'invited',
    respondedAt: u === owner || replies[String(u._id)] ? new Date() : null,
  }));
  await list.save();
  return list;
}

module.exports = { TIMEZONE, epoch, idsOf, accepted, createPerson, connect, createGroup, newList, tasksOn, recurringEvent, eventList, dayAt, dateKey };
