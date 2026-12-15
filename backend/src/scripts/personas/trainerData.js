// Pure data for Dana's coaching business: programmes and 15 clients with their
// weekly session slots and notes. All content is invented.
const { PROGRAMME: FOUNDATIONS } = require('../showcase/data');

const ex = (title, sets, reps, rest, startKg, setGroup) => ({
  title,
  sets,
  reps,
  rest,
  ...(startKg ? { startKg } : {}),
  ...(setGroup ? { setGroup } : {}),
});

const PROGRAMMES = {
  foundations: FOUNDATIONS,
  hypertrophy: {
    name: 'Hypertrophy: Upper / Lower',
    description: 'Four sessions a week, 8–12 reps, last set close to failure.',
    sessions: [
      { title: 'Upper A', exercises: [ex('Bench Press', 4, '8', 120, 60), ex('Lat Pulldown', 4, '10', 90, 50), ex('Lateral Raise', 3, '12', 60, 8, 'A'), ex('Cable Curl', 3, '12', 60, 15, 'A')] },
      { title: 'Lower A', exercises: [ex('Back Squat', 4, '8', 150, 80), ex('Romanian Deadlift', 3, '10', 120, 60), ex('Leg Curl', 3, '12', 60, 35), ex('Calf Raise', 3, '15', 45, 40)] },
      { title: 'Upper B', exercises: [ex('Overhead Press', 4, '8', 120, 40), ex('Chest-supported Row', 4, '10', 90, 22), ex('Dip', 3, '10', 90), ex('Face Pull', 3, '15', 45, 15)] },
      { title: 'Lower B', exercises: [ex('Trap Bar Deadlift', 4, '6', 150, 100), ex('Bulgarian Split Squat', 3, '10', 90, 14), ex('Hip Thrust', 3, '10', 90, 80), ex('Plank', 3, '45s', 45)] },
    ],
  },
  runStrong: {
    name: 'Run Strong: half-marathon support',
    description: 'Two strength sessions around the running plan. Keep them short on long-run weeks.',
    sessions: [
      { title: 'Strength 1', exercises: [ex('Goblet Squat', 3, '10', 60, 16), ex('Single-leg RDL', 3, '8', 60, 12), ex('Step-up', 3, '10', 60, 10), ex('Copenhagen Plank', 3, '20s', 45)] },
      { title: 'Strength 2', exercises: [ex('Trap Bar Deadlift', 3, '5', 120, 60), ex('Calf Raise', 3, '15', 45, 20), ex('Dead Bug', 3, '10', 45), ex('Push-up', 3, '10', 60)] },
    ],
  },
  rehab: {
    name: 'Knee rehab & balance',
    description: 'Slow and controlled. Stop any exercise that causes sharp pain.',
    sessions: [
      { title: 'Rehab A', exercises: [ex('Box Squat', 3, '8', 60), ex('Terminal Knee Extension', 3, '15', 45), ex('Single-leg Balance', 3, '30s', 30), ex('Calf Raise', 2, '12', 45)] },
      { title: 'Rehab B', exercises: [ex('Step-up', 3, '8', 60), ex('Glute Bridge', 3, '12', 45), ex('Tandem Walk', 3, '30s', 30), ex('Band Pull-apart', 2, '15', 30)] },
    ],
  },
  mobility: {
    name: 'Mobility flow',
    description: 'Thirty minutes, twice a week. Breathe through each position.',
    sessions: [
      { title: 'Flow A', exercises: [ex("World's Greatest Stretch", 2, '5', 30), ex('90/90 Hip Switch', 2, '8', 30), ex('Thoracic Rotation', 2, '8', 30), ex('Deep Squat Hold', 2, '45s', 30)] },
      { title: 'Flow B', exercises: [ex('Cat-Cow', 2, '10', 30), ex('Couch Stretch', 2, '45s', 30), ex('Jefferson Curl', 2, '6', 45, 5), ex('Dead Hang', 2, '30s', 45)] },
    ],
  },
};

/** `days`: ISO weekday numbers, 1 = Monday … 7 = Sunday. */
const slot = (days, time, location = 'Kerr Strength Studio', durationMinutes = 60) => ({ days, time, location, durationMinutes });

const CLIENTS = [
  { key: 'mark', programme: 'foundations', schedule: slot([2, 4], '07:00'), history: true, goals: 'Get back to five-a-side fitness without the hamstring flaring.', notes: 'Early starts only: school run from 08:15. Tight hamstrings, warm up longer.' },
  { key: 'claire', programme: 'runStrong', schedule: slot([1], '18:30'), history: true, goals: 'Finish the city half-marathon in April under 2:10.', notes: 'Runs Wed + Sat. Mondays are the only free evening: kids at swimming.' },
  { key: 'owen', programme: 'hypertrophy', schedule: slot([1, 3, 5], '12:30', 'Kerr Strength Studio', 45), history: true, goals: 'Add 5 kg lean mass by summer.', notes: 'Lunch-break sessions, keep to 45 min. Eats too little on rest days.' },
  { key: 'tom', programme: 'foundations', schedule: slot([2], '19:00'), goals: 'Conditioning for football; fewer ankle rolls.', notes: 'Plays Thursdays: no heavy legs on Tuesday after week 4.' },
  { key: 'kwame', programme: 'hypertrophy', schedule: slot([6], '09:00'), goals: 'First pull-up, then five.', notes: 'Saturday only. Very consistent, logs everything.' },
  { key: 'sofia', programme: 'mobility', schedule: slot([3], '08:00', 'Online', 30), goals: 'Ease desk-job back pain.', notes: 'Remote sessions on video. Prefers cues over counting reps.' },
  { key: 'peter', programme: 'rehab', schedule: slot([5], '10:00'), history: true, goals: 'Walk the coast path in May after knee surgery.', notes: 'Age 69, right knee replacement (Aug). Physio cleared loading. Check swelling each session.' },
  { key: 'kate', programme: 'foundations', schedule: slot([1, 4], '06:30'), history: true, goals: 'Strength base before a ski trip in February.', notes: 'Travels for work every other week: send the hotel-gym version.' },
  { key: 'nadia', programme: 'mobility', schedule: slot([4], '17:30'), goals: 'Improve hip mobility for climbing.', notes: 'Student budget: on the 4-session pack.' },
  { key: 'rachel', programme: 'runStrong', schedule: slot([6], '10:30'), goals: 'Return to running postpartum.', notes: 'Six months postpartum, cleared by GP. No jumping yet.' },
  { key: 'grace', programme: 'foundations', schedule: slot([2], '12:00'), goals: 'Bone density: lift heavier safely.', notes: 'Osteopenia diagnosis. Progress slowly, avoid loaded flexion.' },
  { key: 'hamid', programme: 'rehab', schedule: slot([3], '18:00'), goals: 'Lower back pain gone for good.', notes: 'Long-haul driver, irregular weeks. Texts the day before if he can come.' },
  { key: 'elena', programme: 'hypertrophy', schedule: slot([1, 3], '07:30'), goals: 'Compete in her first powerlifting meet.', notes: 'Meet date: 14 March. Peak block starts mid-February.' },
  { key: 'george', programme: 'foundations', status: 'invited', goals: 'Lose 10 kg before the wedding.', notes: 'Referred by Tom. Invite sent; follow up on Friday.' },
  { key: 'ines', programme: 'mobility', status: 'archived', goals: 'Mobility while pregnant.', notes: 'Paused for maternity leave. Check in around March.' },
];

/** Per-client coach notes left on the assigned programme (Note model). */
const CLIENT_NOTES = {
  mark: [{ title: 'Week 3 review', body: 'RDL form much better. Add 2.5 kg next week.', visibility: 'shared' }],
  owen: [
    { title: 'Nutrition', body: 'Aim for 140 g protein. Shared a simple meal plan.', visibility: 'shared' },
    { title: 'Private', body: 'Mentioned stress at work: keep sessions upbeat.', visibility: 'private' },
  ],
  peter: [{ title: 'Swelling check', body: 'Mild swelling after step-ups last Friday. Reduced height to 20 cm.', visibility: 'shared' }],
  kate: [{ title: 'Hotel gym version', body: 'Swap trap bar for dumbbell RDL; carries with suitcase if needed!', visibility: 'shared' }],
  elena: [{ title: 'Meet prep', body: 'Openers: squat 90, bench 50, deadlift 115. Revisit in February.', visibility: 'private' }],
  grace: [{ title: 'Progress', body: 'Deadlift up to 50 kg with good form.', visibility: 'shared' }],
};

/** Dates (as day offsets from today) of a client's sessions within [from, to]. */
function sessionOffsets(schedule, now, from = -14, to = 14) {
  const today = ((new Date(now).getUTCDay() + 6) % 7) + 1;
  const offsets = [];
  for (let d = from; d <= to; d += 1) {
    const weekday = ((((today - 1 + d) % 7) + 7) % 7) + 1;
    if (schedule.days.includes(weekday)) offsets.push(d);
  }
  return offsets;
}

module.exports = { PROGRAMMES, CLIENTS, CLIENT_NOTES, sessionOffsets };
