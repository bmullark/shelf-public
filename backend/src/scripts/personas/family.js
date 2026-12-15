// Persona 3: the Brennans. Claire and Mark (group admins) run the schedules of
// Mia (13) and Finn (10): lessons, training, homework and checks, chores, and the
// parents' own family-admin rota. Child accounts: docs/future/child-accounts-compliance.md.
const { GROUPS } = require('./cast');
const { rota } = require('./rota');
const { createGroup, newList, tasksOn, accepted, recurringEvent, eventList, epoch, dayAt } = require('./helpers');

async function childActivities(now, parents, child, { name, color, events, practice }) {
  const list = await newList(parents[0], [...parents, child], { name, type: 'hobby', color, group: parents.group });
  const created = await tasksOn(list, parents[0], events.map(({ driver, ...e }) => recurringEvent(now, { ...e, ...accepted(child, driver) })));
  await tasksOn(
    list,
    parents[0],
    practice.map((p, i) => ({ ...p, ...accepted(child), sortOrder: events.length + i, ...(p.linkTo != null ? { linkedEvent: created[p.linkTo]._id } : {}) }))
  );
  return list;
}

async function homework(now, family, { claire, mark, mia, finn }) {
  const list = await newList(claire, [mark, mia, finn], { name: 'Homework', type: 'standard', color: 2, group: family._id });
  const due = (d) => epoch(dayAt(now, d, 17));
  const pairs = [
    { title: 'Maths worksheet: fractions', child: mia, checker: claire, d: 1 },
    { title: 'English: book review of "Holes"', child: mia, checker: mark, d: 4 },
    { title: 'Science: solar system poster', child: finn, checker: mark, d: 2 },
    { title: 'Spelling list week 14', child: finn, checker: claire, d: 3 },
    { title: 'French vocab quiz prep', child: mia, checker: claire, d: -1, done: true },
  ];
  const work = await tasksOn(list, claire, pairs.map((p) => ({ title: p.title, deadline: due(p.d), ...accepted(p.child), ...(p.done ? { state: 'done' } : {}) })));
  await tasksOn(
    list,
    claire,
    pairs.map((p, i) => ({
      title: `Check ${p.child.name.split(' ')[0]}'s ${p.title.split(':')[0].toLowerCase()}`,
      description: `Look over "${p.title}" before it goes in.`,
      deadline: due(p.d),
      sortOrder: pairs.length + i,
      checkOf: work[i]._id,
      ...accepted(p.checker),
      ...(p.done ? { state: 'done' } : {}),
    }))
  );
  return list;
}

async function familyAdmin(now, family, { claire, mark }) {
  const list = await newList(claire, [mark], { name: 'Family admin', type: 'household', color: 5, group: family._id, description: 'Parents only. Weekly jobs take turns between Claire and Mark.' });
  const weekly = ['Meal plan + online shop', 'Read the school newsletters', 'Sort the laundry mountain'];
  await tasksOn(list, claire, [
    ...weekly.map((title, i) => ({ title, recurrence: 'weekly', effort: 30, ...rota([claire, mark], i) })),
    { title: 'Pay the school trip fee (€35)', deadline: epoch(dayAt(now, 2, 12)), ...accepted(mark) },
    { title: 'Book kids’ dentist check-ups', recurrence: 'bi-annually', deadline: epoch(dayAt(now, 14, 12)), ...accepted(claire) },
    { title: 'Renew car insurance', recurrence: 'annually', deadline: epoch(dayAt(now, 24, 12)), ...accepted(mark) },
    { title: 'Sign Finn up for spring football term', deadline: epoch(dayAt(now, 10, 12)), ...accepted(claire) },
    { title: 'Order school shoes for Mia', state: 'done', ...accepted(claire) },
  ]);
}

async function kidsChores(family, { claire, mia, finn }) {
  const list = await newList(claire, [mia, finn], { name: 'Kids’ jobs', type: 'household', color: 2, group: family._id, description: 'Pocket-money jobs. Tick them off and show Mum or Dad.' });
  await tasksOn(list, claire, [
    { title: 'Feed the cat', recurrence: 'daily', effort: 5, ...accepted(finn) },
    { title: 'Set the table for dinner', recurrence: 'daily', effort: 5, ...accepted(mia) },
    { title: 'Tidy your bedroom', recurrence: 'weekly', effort: 20, ...accepted(mia) },
    { title: 'Tidy your bedroom', recurrence: 'weekly', effort: 20, ...accepted(finn) },
    { title: 'Water the plants', recurrence: 'weekly', effort: 10, ...accepted(finn) },
    { title: 'Help unload the shopping', recurrence: 'weekly', effort: 10, ...accepted(mia) },
    { title: 'Empty the dishwasher', recurrence: 'daily', effort: 10, ...rota([mia, finn], 0) },
    { title: 'Take the bins out', recurrence: 'weekly', effort: 5, ...rota([finn, mia], 0) },
  ]);
}

async function seedFamily({ people, now }) {
  const { group: family } = await createGroup(GROUPS.brennans, people);
  const { claire, mark, mia, finn } = people;
  const parents = Object.assign([claire, mark], { group: family._id });

  await childActivities(now, parents, mia, {
    name: 'Mia: music & swimming',
    color: 5,
    events: [
      { title: 'Piano lesson', days: [2], time: '16:00', minutes: 45, location: 'Westside Music School', driver: claire },
      { title: 'Swimming squad', days: [1, 3], time: '17:30', minutes: 90, location: 'Leisure Centre pool', driver: mark },
    ],
    practice: [
      { title: 'Piano practice (20 min)', recurrence: 'daily', effort: 20 },
      { title: 'Learn the Grade 3 scales', linkTo: 0, effort: 30 },
      { title: 'Pack swim kit + goggles', linkTo: 1, effort: 5 },
    ],
  });
  await childActivities(now, parents, finn, {
    name: 'Finn: football & violin',
    color: 3,
    events: [
      { title: 'Football training', days: [4], time: '17:00', minutes: 75, location: 'Riverside Park pitches', driver: mark },
      { title: 'Football match', days: [6], time: '09:30', minutes: 90, location: 'Away fixtures vary', driver: mark },
      { title: 'Violin lesson', days: [5], time: '15:30', minutes: 30, location: 'School music room', driver: claire },
    ],
    practice: [
      { title: 'Violin practice (15 min)', recurrence: 'daily', effort: 15 },
      { title: 'Wash football kit', linkTo: 1, effort: 10 },
    ],
  });

  await homework(now, family, people);
  await familyAdmin(now, family, people);
  await kidsChores(family, people);

  const groceries = await newList(mark, [claire], { name: 'Family groceries', type: 'shopping', color: 1, group: family._id });
  await tasksOn(groceries, mark, ['Lunchbox snacks', 'Cereal', 'Apples', 'Pasta', 'Cat food'].map((title) => ({ title })));

  const concert = await eventList(claire, [mark, mia, finn], { name: 'Mia’s winter concert', color: 2, group: family._id, deadline: dayAt(now, 8, 18, 30), description: 'School hall. Mia plays piano in the second half.' }, { [mark._id]: 'going', [finn._id]: 'going', [mia._id]: 'going' });
  await tasksOn(concert, claire, [
    { title: 'Iron Mia’s black dress', ...accepted(claire) },
    { title: 'Ask Grandma and Grandpa to come', state: 'done', ...accepted(claire) },
    { title: 'Leave work early', ...accepted(mark) },
  ]);
  return { family };
}

module.exports = { seedFamily };
