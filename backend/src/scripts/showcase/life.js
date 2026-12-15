const Group = require('../../models/Group');
const List = require('../../models/List');
const Task = require('../../models/Task');
const TaskCompletion = require('../../models/TaskCompletion');
const DailyPlan = require('../../models/DailyPlan');
const Notification = require('../../models/Notification');
const User = require('../../models/User');
const { dayAt, dateKey, weekStart } = require('./data');

/** Task `deadline` / `startTime` are epoch-ms strings. */
const epoch = (date) => String(date.getTime());

const ids = (...users) => users.map((u) => u._id);

const newList = (owner, members, fields) =>
  List.create({ owner: owner._id, members: ids(...members), admins: [owner._id], ...fields });

const tasksOn = (list, owner, items) =>
  Task.insertMany(
    items.map((item, i) => ({ owner: owner._id, list: list._id, sortOrder: i, state: 'todo', ...item }))
  );

/** Alex + Sam share a household group with a chores list and a shopping list. */
async function seedHousehold({ alex, sam }) {
  const home = await Group.create({
    name: 'Our flat',
    type: 'household',
    owner: alex._id,
    users: ids(alex, sam),
    admins: ids(alex, sam),
    autoAcceptAssignments: true,
  });
  const chores = await newList(alex, [alex, sam], { name: 'Home chores', type: 'household', color: 2, group: home._id });
  const accepted = (u) => ({ assignees: [u._id], assigneeStatus: { [String(u._id)]: 'accepted' } });
  await tasksOn(chores, alex, [
    { title: 'Empty the dishwasher', recurrence: 'daily', effort: 5, state: 'done', ...accepted(alex) },
    { title: 'Take the bins out', recurrence: 'weekly', effort: 5, ...accepted(sam) },
    { title: 'Hoover the living room', recurrence: 'weekly', effort: 20, ...accepted(alex) },
    { title: 'Change the bed sheets', recurrence: 'bi-weekly', effort: 15, ...accepted(sam) },
    { title: 'Descale the kettle', recurrence: 'monthly', effort: 10 },
    { title: 'Defrost the freezer', recurrence: 'quarterly', effort: 45 },
  ]);

  const groceries = await newList(sam, [sam, alex], { name: 'Groceries', type: 'shopping', color: 6, group: home._id });
  const item = (title, quantity, unit, category, owner = alex, state = 'todo') => ({
    title,
    owner: owner._id,
    state,
    metadata: { quantity, unit, category },
  });
  await tasksOn(groceries, sam, [
    item('Oat milk', 2, 'cartons', 'Dairy & alternatives', sam),
    item('Bananas', 6, '', 'Fruit & veg'),
    item('Spinach', 1, 'bag', 'Fruit & veg', sam),
    item('Chicken thighs', 1, 'kg', 'Meat & fish'),
    item('Greek yoghurt', 1, 'tub', 'Dairy & alternatives'),
    item('Sourdough loaf', 1, '', 'Bakery', sam, 'done'),
    item('Coffee beans', 1, 'bag', 'Cupboard', alex, 'done'),
  ]);

  await Promise.all([
    User.updateOne({ _id: alex._id }, { $addToSet: { groups: home._id, lists: { $each: [chores._id, groceries._id] }, pinnedLists: groceries._id } }),
    User.updateOne({ _id: sam._id }, { $addToSet: { groups: home._id, lists: { $each: [chores._id, groceries._id] }, pinnedLists: groceries._id } }),
  ]);
  return { home, chores, groceries };
}

/** Alex's own lists: to-dos, a creative project, a hobby with a weekly target and lesson, a one-off event. */
async function seedPersonal({ alex, sam, now }) {
  const todo = await List.findById(alex.defaultTodoList);
  const [dentist] = await tasksOn(todo, alex, [
    { title: 'Book a dentist check-up', deadline: epoch(dayAt(now, 3, 17)), priority: 2, effort: 10 },
    { title: 'Renew passport', deadline: epoch(dayAt(now, 21, 17)), priority: 3, effort: 30 },
    { title: 'Reply to the landlord about the boiler', effort: 10 },
    { title: 'Return the jacket', effort: 20, state: 'done' },
  ]);

  const film = await newList(alex, [alex], { name: 'Short film: "Night Bus"', type: 'project', color: 8, deadline: dayAt(now, 42, 18) });
  const [, screenplay] = await tasksOn(film, alex, [
    { title: 'Write the one-page treatment', state: 'done', effort: 90 },
    { title: 'Draft the screenplay (act 2)', state: 'in_progress', effort: 120 },
    { title: 'Storyboard the opening scene', state: 'in_progress', effort: 60 },
    { title: 'Scout the bus depot location', effort: 90 },
    { title: 'Hold casting call for the lead', effort: 180 },
    { title: 'Book camera and sound kit', deadline: epoch(dayAt(now, 28, 12)), effort: 30 },
  ]);

  const guitar = await newList(alex, [alex], {
    name: 'Guitar',
    type: 'hobby',
    color: 10,
    settings: { weeklyQuota: 3 },
  });
  const [practice, lesson] = await tasksOn(guitar, alex, [
    { title: 'Practise 20 minutes', recurrence: 'daily', effort: 20 },
    {
      title: 'Guitar lesson',
      effort: 45,
      eventSchedule: {
        daysOfWeek: [4],
        intervalWeeks: 1,
        startTime: '18:30',
        durationMinutes: 45,
        timezone: 'Europe/London',
        startDate: dateKey(dayAt(now, -28)),
        location: 'Northside Music School',
      },
    },
  ]);
  const [prep] = await tasksOn(guitar, alex, [
    { title: 'Learn the new chord progression', effort: 30, linkedEvent: lesson._id, sortOrder: 2 },
  ]);
  const monday = weekStart(now);
  await TaskCompletion.insertMany(
    [1, 2].map((h) => ({
      task: practice._id,
      user: alex._id,
      list: guitar._id,
      completedAt: new Date(Math.max(monday.getTime() + h * 60 * 1000, now.getTime() - h * 26 * 60 * 60 * 1000)),
    }))
  );

  const dinner = await newList(alex, [alex], { name: "Sam's birthday dinner", type: 'event', color: 12, deadline: dayAt(now, 10, 19, 30) });
  await tasksOn(dinner, alex, [
    { title: 'Book a table for six', state: 'done' },
    { title: 'Order the cake', deadline: epoch(dayAt(now, 8, 12)) },
    { title: 'Wrap the present' },
  ]);

  await User.updateOne(
    { _id: alex._id },
    { $addToSet: { lists: { $each: [film._id, guitar._id, dinner._id] }, contacts: sam._id } }
  );
  await User.updateOne({ _id: sam._id }, { $addToSet: { contacts: alex._id } });
  return { dentist, screenplay, prep };
}

/** Today's plan: next workout, project work, a chore and lesson prep, some already done. */
async function seedTodayPlan({ alex, now, nextSession, personal, household }) {
  const dishwasher = await Task.findOne({ list: household.chores._id, title: 'Empty the dishwasher' });
  const at = (h) => dayAt(now, 0, h);
  await DailyPlan.create({
    user: alex._id,
    date: DailyPlan.normalizeDate(now),
    userConfirmed: true,
    items: [
      { task: dishwasher._id, order: 0, status: 'completed', completedAt: at(7) },
      { task: nextSession._id, order: 1, status: 'planned' },
      { task: personal.dentist._id, order: 2, status: 'completed', completedAt: at(9) },
      { task: personal.screenplay._id, order: 3, status: 'in_progress', startedAt: at(10) },
      { task: personal.prep._id, order: 4, status: 'planned' },
    ],
  });
}

async function seedNotifications({ alex, sam, jordan, programmeList, household }) {
  await Notification.insertMany([
    {
      recipient: alex._id,
      type: 'programme_assigned',
      title: 'New programme from your coach',
      message: `${jordan.name} assigned you "${programmeList.name}"`,
      data: { listId: String(programmeList._id), trainerId: String(jordan._id) },
      actionType: 'view_list',
    },
    {
      recipient: alex._id,
      type: 'list_shared',
      title: 'List shared with you',
      message: `${sam.name} shared "${household.groceries.name}" with you`,
      data: { listId: String(household.groceries._id) },
      actionType: 'view_list',
    },
  ]);
}

module.exports = { seedHousehold, seedPersonal, seedTodayPlan, seedNotifications };
