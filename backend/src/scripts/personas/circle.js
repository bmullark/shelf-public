// Circle examples (docs/features/circle.md): today's plans, this week's
// intentions, day / week / list shares and follows, celebrations, and the
// cheers, notes and nudges they've swapped. Writes
// notifications directly so seeding sends no pushes.
const CircleShare = require('../../models/CircleShare');
const CircleFollow = require('../../models/CircleFollow');
const CircleMoment = require('../../models/CircleMoment');
const WeeklyPlan = require('../../models/WeeklyPlan');
const DailyPlan = require('../../models/DailyPlan');
const Encouragement = require('../../models/Encouragement');
const Group = require('../../models/Group');
const List = require('../../models/List');
const Notification = require('../../models/Notification');
const User = require('../../models/User');
const { GROUPS } = require('./cast');
const { PLANS, WEEKS, LISTS, SHARES, MOMENTS, ENCOURAGEMENTS } = require('./circleData');
const { cheerMessage, NUDGE_LABELS } = require('../../utils/circleNotifications');
const { momentMessage } = require('../../utils/circleCelebrations');
const { TIMEZONE, tasksOn, dayAt, dateKey } = require('./helpers');

const DAY_MS = 24 * 60 * 60 * 1000;

/** Each person's plan for today; returns title → task per person. */
async function seedPlans(people, now) {
  const tasksByPerson = {};
  for (const [key, items] of Object.entries(PLANS)) {
    const user = people[key];
    const list = await List.findById(user.defaultTodoList);
    const tasks = await tasksOn(list, user, items.map((item) => ({
      title: item.title,
      hiddenFromCircle: Boolean(item.hiddenFromCircle),
      ...(item.status === 'completed' ? { state: 'done' } : item.status === 'in_progress' ? { state: 'in_progress' } : {}),
    })));
    tasksByPerson[key] = Object.fromEntries(tasks.map((t) => [t.title, t]));
    await DailyPlan.create({
      user: user._id,
      date: DailyPlan.normalizeDate(now),
      userConfirmed: true,
      items: items.map((item, order) => ({
        task: tasks[order]._id,
        order,
        status: item.status || 'planned',
        ...(item.status === 'completed' ? { completedAt: dayAt(now, 0, item.at) } : {}),
        ...(item.status === 'in_progress' ? { startedAt: dayAt(now, 0, item.at) } : {}),
      })),
    });
  }
  return tasksByPerson;
}

async function seedWeeks(people, tasksByPerson, now) {
  for (const [key, intentions] of Object.entries(WEEKS)) {
    await WeeklyPlan.create({
      user: people[key]._id,
      weekStartDate: WeeklyPlan.getWeekStart(now),
      intentions: intentions.map(({ label, task, targetCount }) => ({ label, targetCount, task: tasksByPerson[key][task]._id })),
    });
  }
}

async function seedShares(people) {
  const groups = {};
  for (const key of new Set(SHARES.map((s) => s.audience.group).filter(Boolean))) {
    groups[key] = await Group.findOne({ name: GROUPS[key].name, owner: people[GROUPS[key].owner]._id });
  }
  const lists = {};
  for (const [key, { owner, name }] of Object.entries(LISTS)) lists[key] = await List.findOne({ owner: people[owner]._id, name });
  const notifications = [];
  for (const spec of SHARES) {
    const owner = people[spec.owner];
    const share = await CircleShare.create({
      owner: owner._id,
      audience: spec.audience.group ? { group: groups[spec.audience.group]._id } : { user: people[spec.audience.user]._id },
      subject: spec.subject || 'daily_plan',
      list: spec.list ? lists[spec.list]._id : null,
      detail: spec.detail,
      celebrate: Boolean(spec.celebrate),
    });
    const follows = await CircleFollow.insertMany(
      Object.entries(spec.follows).map(([key, status]) => ({ share: share._id, follower: people[key]._id, owner: owner._id, status }))
    );
    follows.filter((f) => f.status === 'pending').forEach((follow) =>
      notifications.push({
        recipient: follow.follower,
        type: 'circle_invitation',
        title: 'Circle invitation',
        message: `${owner.name} wants to share how their day is going with you`,
        data: { followId: String(follow._id), ownerId: String(owner._id) },
        actionRequired: true,
        actionType: 'view_circle',
      })
    );
  }
  return notifications;
}

function encouragementDocs(people, tasksByPerson, now) {
  const day = dateKey(now);
  const expiresAt = new Date(now.getTime() + 7 * DAY_MS);
  return ENCOURAGEMENTS.map((e) => {
    const task = e.task ? tasksByPerson[e.to][e.task] : null;
    return {
      from: people[e.from]._id,
      to: people[e.to]._id,
      kind: e.kind,
      day,
      task: task?._id ?? null,
      targetKey: task ? `task:${task._id}` : `date:${day}`,
      ...(e.kind === 'cheer' ? { emoji: e.emoji } : { expiresAt }),
      ...(e.kind === 'nudge' ? { template: e.template } : {}),
      ...(e.text ? { text: e.text } : {}),
    };
  });
}

/** What the recipients' notification lists would hold: a cheer digest each, and one per note or nudge. */
function encouragementNotifications(people, day) {
  const cheerNames = {};
  const rows = [];
  for (const e of ENCOURAGEMENTS) {
    const sender = people[e.from];
    const recipient = people[e.to]._id;
    if (e.kind === 'cheer') {
      cheerNames[e.to] = [...new Set([...(cheerNames[e.to] || []), sender.name])];
    } else if (e.kind === 'plan_note') {
      rows.push({ recipient, type: 'plan_note_received', title: `Note from ${sender.name}`, message: e.text, data: { day, fromId: String(sender._id) } });
    } else {
      rows.push({ recipient, type: 'nudge_received', title: `${sender.name} nudged you`, message: NUDGE_LABELS[e.template], data: { fromId: String(sender._id) } });
    }
  }
  for (const [key, names] of Object.entries(cheerNames)) {
    rows.push({ recipient: people[key]._id, type: 'cheer_received', title: 'Cheers', message: cheerMessage(names), data: { names, day } });
  }
  return rows;
}

/** Today's celebrations, and a notification for each follower who'd have been told. */
async function seedMoments(people, now) {
  const day = dateKey(now);
  const rows = [];
  for (const spec of MOMENTS) {
    const owner = people[spec.owner];
    const label = spec.intention === undefined ? '' : WEEKS[spec.owner][spec.intention].label;
    const intents = spec.intention === undefined ? [] : (await WeeklyPlan.findOne({ user: owner._id })).intentions;
    const key = spec.kind === 'day_done' ? `day:${day}` : `intention:${dateKey(WeeklyPlan.getWeekStart(now))}:${intents[spec.intention]._id}`;
    const moment = await CircleMoment.create({ owner: owner._id, kind: spec.kind, subject: spec.subject, key, label, day });
    const followers = SHARES.filter((s) => s.owner === spec.owner && (s.subject || 'daily_plan') === spec.subject && s.celebrate)
      .flatMap((s) => Object.entries(s.follows).filter(([, status]) => status === 'following').map(([k]) => k));
    for (const follower of new Set(followers)) {
      rows.push({ recipient: people[follower]._id, type: 'circle_celebration', title: 'Celebrate', message: momentMessage(owner.name, moment), data: { momentId: String(moment._id), ownerId: String(owner._id) }, actionType: 'view_circle' });
    }
  }
  return rows;
}

async function seedCircle({ people, now }) {
  const sharers = [...new Set(SHARES.flatMap((s) => [s.owner, ...Object.keys(s.follows)]))];
  await User.updateMany({ _id: { $in: sharers.map((k) => people[k]._id) } }, { $set: { 'circlePreferences.timezone': TIMEZONE } });
  const tasksByPerson = await seedPlans(people, now);
  await seedWeeks(people, tasksByPerson, now);
  const invitations = await seedShares(people);
  const celebrations = await seedMoments(people, now);
  await Encouragement.insertMany(encouragementDocs(people, tasksByPerson, now));
  await Notification.insertMany([...invitations, ...celebrations, ...encouragementNotifications(people, dateKey(now))]);
}

module.exports = { seedCircle };
