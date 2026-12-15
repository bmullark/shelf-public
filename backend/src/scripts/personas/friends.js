// Persona 5: friend groups. The Weekenders (close friends: trips, dinners, gifts),
// Thursday 5-a-side (weekly availability) and two shared creative projects.
const { GROUPS } = require('./cast');
const { KITTIES, seedKitty } = require('./kitty');
const { createGroup, newList, tasksOn, accepted, eventList, epoch, dayAt } = require('./helpers');

const THURSDAY = 4;

/** Day offsets of the next `count` Thursdays (today included). */
function nextThursdays(now, count) {
  const today = new Date(now).getUTCDay();
  const first = (THURSDAY - today + 7) % 7;
  return Array.from({ length: count }, (_, i) => first + i * 7);
}

async function weekenders(now, people) {
  const { group } = await createGroup(GROUPS.weekenders, people);
  const { kate, leo, ana, sofia, kwame, rachel } = people;

  const trip = await eventList(
    kate,
    [leo, ana, sofia, kwame, rachel],
    { name: 'Peak District cottage weekend', color: 4, group: group._id, deadline: dayAt(now, 36, 16), endsAt: dayAt(now, 38, 12), description: 'Fri–Sun. Cottage sleeps 6, dog-friendly.' },
    { [leo._id]: 'going', [ana._id]: 'going', [sofia._id]: 'going', [kwame._id]: 'maybe', [rachel._id]: 'declined' }
  );
  await tasksOn(trip, kate, [
    { title: 'Pay cottage deposit (€320, in the kitty)', state: 'done', ...accepted(kate) },
    { title: 'Plan the Saturday hike', ...accepted(leo) },
    { title: 'Car shares: who drives?', ...accepted(sofia) },
    { title: 'Big Saturday dinner menu', ...accepted(ana) },
  ]);
  await seedKitty(group, GROUPS.weekenders.members, people, KITTIES.weekenders, now);

  const dinner = await eventList(sofia, [kate, leo, ana, kwame, rachel], { name: 'Dinner at Sofia’s', color: 2, group: group._id, deadline: dayAt(now, 9, 19, 30) }, { [kate._id]: 'going', [rachel._id]: 'going', [leo._id]: 'going', [ana._id]: 'going' });
  await tasksOn(dinner, sofia, [
    { title: 'Bring dessert', ...accepted(rachel) },
    { title: 'Bring wine', ...accepted(leo, kwame) },
  ]);

  const gifts = await newList(kate, [leo, ana, sofia, kwame], { name: 'Birthday gifts', type: 'standard', color: 1, group: group._id, description: 'Pooled presents. Keep the birthday person off this list!' });
  await tasksOn(gifts, kate, [
    { title: 'Rachel (12 Jan): pottery class voucher', deadline: epoch(dayAt(now, 30, 12)), ...accepted(kate) },
    { title: 'Collect €15 each for Rachel’s gift', ...accepted(sofia) },
    { title: 'Kwame (3 Feb): vinyl from his wishlist', ...accepted(leo) },
    { title: 'Leo (Nov): climbing chalk bag', state: 'done', ...accepted(ana) },
  ]);
}

async function football(now, people) {
  const { group, members } = await createGroup(GROUPS.football, people);
  const { tom, mark, kwame, owen, leo, jamal, ben, luca, sven } = people;
  const others = members.filter((m) => m !== tom);
  const replies = [
    { [mark._id]: 'going', [kwame._id]: 'going', [owen._id]: 'going', [jamal._id]: 'going', [ben._id]: 'declined', [luca._id]: 'going', [sven._id]: 'maybe' },
    { [mark._id]: 'going', [kwame._id]: 'maybe', [leo._id]: 'going', [luca._id]: 'going' },
    {},
  ];
  for (const [i, offset] of nextThursdays(now, 3).entries()) {
    const date = dayAt(now, offset, 20);
    const label = date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
    const match = await eventList(tom, others, { name: `5-a-side · ${label}`, color: 3, group: group._id, deadline: date, endsAt: dayAt(now, offset, 21), description: 'Riverside Sports Centre, pitch 2. €6 each. Need 10.' }, replies[i]);
    await tasksOn(match, tom, [{ title: 'Bring bibs and the ball', ...accepted(i % 2 ? sven : jamal) }]);
  }

  const admin = await newList(tom, [mark, kwame], { name: 'Football admin', type: 'standard', color: 4, group: group._id });
  await tasksOn(admin, tom, [
    { title: 'Book the pitch for January', deadline: epoch(dayAt(now, 12, 12)), ...accepted(tom) },
    { title: 'Collect December pitch money', ...accepted(kwame) },
    { title: 'Order new bibs', state: 'done', ...accepted(mark) },
  ]);
}

async function creativeProjects(now, { sofia, ana, leo, kwame }) {
  const zine = await newList(sofia, [ana], { name: 'Riso zine #3: "Night Shifts"', type: 'project', color: 5, deadline: dayAt(now, 45, 18) });
  await tasksOn(zine, sofia, [
    { title: 'Collect contributor pieces', state: 'done', ...accepted(sofia) },
    { title: 'Illustrate the cover', state: 'in_progress', ...accepted(ana) },
    { title: 'Lay out 24 pages', ...accepted(sofia) },
    { title: 'Book the riso printer', deadline: epoch(dayAt(now, 30, 12)), ...accepted(ana) },
    { title: 'Launch night at the bookshop', ...accepted(sofia, ana) },
  ]);

  const podcast = await newList(leo, [kwame], { name: 'Podcast: "Second Half"', type: 'project', color: 2 });
  await tasksOn(podcast, leo, [
    { title: 'Record episode 6', deadline: epoch(dayAt(now, 4, 19)), ...accepted(leo, kwame) },
    { title: 'Edit episode 5', state: 'in_progress', ...accepted(kwame) },
    { title: 'Design new cover art', ...accepted(leo) },
    { title: 'Pitch a guest: local club coach', ...accepted(kwame) },
  ]);
}

async function seedFriends({ people, now }) {
  await weekenders(now, people);
  await football(now, people);
  await creativeProjects(now, people);
}

module.exports = { seedFriends, nextThursdays };
