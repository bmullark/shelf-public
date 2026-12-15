// Persona 4: the Hughes family. Margaret (68) and Peter (69), retired, with
// Claire, Kate and Owen in their 30s (and son-in-law Mark): Christmas, a family
// holiday, Peter's 70th and a weekly video call.
const List = require('../../models/List');
const { GROUPS } = require('./cast');
const { createGroup, newList, tasksOn, accepted, recurringEvent, eventList, epoch, dayAt } = require('./helpers');

/** Day offset from `now` to the next 24 December (today counts). */
function daysToChristmasEve(now) {
  const today = dayAt(now, 0);
  let eve = Date.UTC(today.getUTCFullYear(), 11, 24);
  if (eve < today.getTime()) eve = Date.UTC(today.getUTCFullYear() + 1, 11, 24);
  return Math.round((eve - today.getTime()) / (24 * 60 * 60 * 1000));
}

async function christmas(now, group, { margaret, peter, claire, kate, owen, mark, mia, finn }) {
  const guests = [peter, claire, kate, owen, mark, mia, finn];
  const eve = daysToChristmasEve(now);
  const xmasEve = dayAt(now, eve, 15);
  const event = await eventList(
    margaret,
    guests,
    { name: 'Christmas at Mum & Dad’s', color: 2, group: group._id, deadline: xmasEve, endsAt: dayAt(now, eve + 2, 20), description: 'Arrive Christmas Eve afternoon. Beds for everyone; Owen on the sofa.' },
    { [peter._id]: 'going', [claire._id]: 'going', [mark._id]: 'going', [mia._id]: 'going', [finn._id]: 'going', [kate._id]: 'going', [owen._id]: 'maybe' }
  );
  await tasksOn(event, margaret, [
    { title: 'Order the turkey from the butcher', state: 'done', ...accepted(peter) },
    { title: 'Collect the turkey', deadline: epoch(dayAt(now, eve - 1, 10)), ...accepted(peter) },
    { title: 'Bring the Christmas pudding', ...accepted(kate) },
    { title: 'Bring board games and the wine', ...accepted(owen) },
    { title: 'Bring crackers + kids’ presents', ...accepted(claire) },
    { title: 'Secret Santa draw (adults, €30)', state: 'done', ...accepted(kate) },
    { title: 'Make up the spare beds', deadline: epoch(dayAt(now, eve - 1, 18)), ...accepted(margaret) },
  ]);
  const food = await List.create({ name: 'Christmas food shop', type: 'shopping', color: 1, owner: margaret._id, members: [margaret._id, peter._id, kate._id], admins: [margaret._id], parentList: event._id, group: group._id });
  await tasksOn(food, margaret, ['Brussels sprouts', 'Parsnips', 'Cranberry sauce', 'Stuffing', 'Brandy butter', 'Mince pies'].map((title) => ({ title })));
}

async function holiday(now, group, { margaret, peter, claire, kate, owen, mark }) {
  const trip = await eventList(
    peter,
    [margaret, claire, kate, owen, mark],
    { name: 'Algarve villa, May', color: 4, group: group._id, deadline: dayAt(now, 150), endsAt: dayAt(now, 160), allDay: true, description: 'Ten days, all of us. Budget roughly €700 per adult including flights.' },
    { [margaret._id]: 'going', [claire._id]: 'going', [mark._id]: 'going', [kate._id]: 'maybe', [owen._id]: 'invited' }
  );
  await tasksOn(trip, peter, [
    { title: 'Shortlist three villas', state: 'done', ...accepted(peter) },
    { title: 'Vote on the villa', deadline: epoch(dayAt(now, 7, 20)), ...accepted(margaret, claire, kate, owen) },
    { title: 'Pay the villa deposit', deadline: epoch(dayAt(now, 21, 12)), ...accepted(peter) },
    { title: 'Book flights once dates are fixed', state: 'in_progress', ...accepted(kate) },
    { title: 'Check passports are in date', ...accepted(claire, owen) },
    { title: 'Arrange a car hire with a child seat', ...accepted(mark) },
  ]);
}

async function seedExtendedFamily({ people, now }) {
  const { group } = await createGroup(GROUPS.hughes, people);
  const { margaret, peter, claire, kate, owen } = people;

  const catchUps = await newList(kate, [margaret, peter, claire, owen], { name: 'Family catch-ups', type: 'standard', color: 1, group: group._id });
  await tasksOn(catchUps, kate, [
    recurringEvent(now, { title: 'Sunday video call', days: [0], time: '18:00', minutes: 45, location: 'Video call', ...accepted(margaret, peter, claire, kate, owen) }),
    { title: 'Show Mum how to share photos to the family album', ...accepted(owen) },
    { title: 'Help Dad set up his new phone', deadline: epoch(dayAt(now, 5, 14)), ...accepted(kate) },
  ]);

  await christmas(now, group, people);
  await holiday(now, group, people);

  const seventy = await newList(margaret, [claire, kate, owen], { name: 'Peter’s 70th (surprise!)', type: 'project', color: 3, group: group._id, deadline: dayAt(now, 95, 19), description: 'Keep this away from Dad. Party at the golf club, about 40 guests.' });
  await tasksOn(seventy, margaret, [
    { title: 'Book the golf club function room', state: 'done', ...accepted(margaret) },
    { title: 'Collect old photos for the slideshow', state: 'in_progress', ...accepted(claire) },
    { title: 'Guest list + invitations', ...accepted(kate) },
    { title: 'Order the cake', deadline: epoch(dayAt(now, 80, 12)), ...accepted(owen) },
    { title: 'Write a speech', ...accepted(kate, owen, claire) },
  ]);

  const parentsHome = await newList(margaret, [peter], { name: 'Home & garden', type: 'household', color: 2 });
  await tasksOn(parentsHome, margaret, [
    { title: 'Boiler service', recurrence: 'annually', deadline: epoch(dayAt(now, 30, 10)), ...accepted(peter) },
    { title: 'Repeat prescriptions', recurrence: 'monthly', deadline: epoch(dayAt(now, 4, 10)), ...accepted(margaret) },
    { title: 'Cover the roses for frost', ...accepted(peter) },
    recurringEvent(now, { title: 'Bridge club', days: [3], time: '14:00', minutes: 150, location: 'Village hall', ...accepted(margaret) }),
    recurringEvent(now, { title: 'Golf with Ray', days: [2], time: '09:00', minutes: 240, location: 'Golf club', ...accepted(peter) }),
  ]);
  return { group };
}

module.exports = { seedExtendedFamily, daysToChristmasEve };
