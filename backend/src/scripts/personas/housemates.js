// Persona 2: five housemates at 12 Elm Street with a chore rota, shared shopping
// and a bills list, with the kitty (cost-splitting ledger) holding a month of shared costs.
const { GROUPS } = require('./cast');
const { KITTIES, seedKitty } = require('./kitty');
const { rota } = require('./rota');
const { createGroup, newList, tasksOn, accepted, recurringEvent, eventList, epoch, dayAt } = require('./helpers');

const CHORES = [
  { title: 'Clean the kitchen', effort: 30 },
  { title: 'Clean the bathroom', effort: 40 },
  { title: 'Hoover stairs and hallway', effort: 20 },
  { title: 'Bins and recycling out (Tue night)', effort: 10 },
  { title: 'Wipe down the fridge, toss old food', effort: 15 },
];

const item = (title, quantity, unit, category, state = 'todo') => ({ title, state, metadata: { quantity, unit, category } });

async function seedHousemates({ people, now }) {
  const { group, members } = await createGroup(GROUPS.elm, people);
  const [leo, ana, tom, nadia, owen] = members;

  const chores = await newList(leo, members, {
    name: 'House chores',
    type: 'household',
    color: 2,
    group: group._id,
    description: 'Chore rota: when you’ve done yours, it passes to the next person.',
  });
  await tasksOn(chores, leo, [
    ...CHORES.map((c, i) => ({
      ...c,
      recurrence: 'weekly',
      ...rota(members, i),
    })),
    { title: 'Descale the shower head', recurrence: 'quarterly', effort: 20 },
    { title: 'Deep-clean the oven', recurrence: 'quarterly', effort: 60, ...accepted(nadia) },
  ]);

  const shopping = await newList(ana, members, { name: 'House shopping', type: 'shopping', color: 1, group: group._id });
  await tasksOn(shopping, ana, [
    item('Toilet roll', 2, 'packs', 'Household'),
    item('Washing-up liquid', 1, '', 'Household'),
    item('Bin bags', 1, 'roll', 'Household'),
    item('Milk', 4, 'litres', 'Dairy & alternatives'),
    item('Coffee', 2, 'bags', 'Cupboard', 'done'),
    item('Olive oil', 1, 'bottle', 'Cupboard'),
  ]);

  const bills = await newList(tom, members, {
    name: 'Bills & kitty',
    type: 'standard',
    color: 5,
    group: group._id,
    description: 'Recurring bill reminders. Who owes what lives in the kitty on the group page.',
  });
  await tasksOn(bills, tom, [
    { title: 'Pay energy bill (€142, split 5)', recurrence: 'monthly', deadline: epoch(dayAt(now, 6, 12)), ...accepted(tom) },
    { title: 'Pay broadband (€45, split 5)', recurrence: 'monthly', deadline: epoch(dayAt(now, 15, 12)), ...accepted(leo) },
    { title: 'Top up the house kitty (€20 each)', recurrence: 'monthly', ...accepted(ana) },
    { title: 'Send rent to the landlord', recurrence: 'monthly', deadline: epoch(dayAt(now, 20, 9)), ...accepted(owen) },
    { title: 'Settle up for the Christmas dinner shop', deadline: epoch(dayAt(now, 12, 18)) },
  ]);

  const meetings = await newList(leo, members, { name: 'House meetings', type: 'household', color: 3, group: group._id });
  await tasksOn(meetings, leo, [
    recurringEvent(now, { title: 'House meeting', days: [0], time: '19:00', intervalWeeks: 4, location: 'Living room' }),
    { title: 'Agree a quiet-hours rule', ...accepted(nadia) },
    { title: 'Decide on a cleaner for the stairs?', ...accepted(tom) },
  ]);

  const xmas = await eventList(
    nadia,
    members,
    { name: 'House Christmas dinner', color: 2, group: group._id, deadline: dayAt(now, 9, 18) },
    { [leo._id]: 'going', [ana._id]: 'going', [tom._id]: 'maybe', [owen._id]: 'going' }
  );
  await tasksOn(xmas, nadia, [
    { title: 'Buy the turkey crown', ...accepted(owen), deadline: epoch(dayAt(now, 7, 18)) },
    { title: 'Secret Santa (€15 limit)', state: 'done', ...accepted(nadia) },
    { title: 'Borrow extra chairs from next door', ...accepted(tom) },
    { title: 'Make the playlist', ...accepted(ana) },
  ]);

  await seedKitty(group, GROUPS.elm.members, people, KITTIES.elm, now);

  return { group, lists: { chores, shopping, bills, meetings, xmas } };
}

module.exports = { seedHousemates, CHORES };
