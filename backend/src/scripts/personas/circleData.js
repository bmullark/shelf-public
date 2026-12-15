// Circle examples for the personas (docs/features/circle.md): today's plans,
// who shares their day, week or a list with whom, celebrations, and the
// cheers, notes and nudges between them.
// Pure data, unit-tested in personas.test.js.

/** Today's plan per person. `status`: planned | in_progress | completed | skipped. */
const PLANS = {
  leo: [
    { title: 'Morning run, 5k', status: 'completed', at: 7 },
    { title: 'Edit podcast episode 12', status: 'in_progress', at: 10 },
    { title: 'Sort out the rent transfer', hiddenFromCircle: true },
    { title: 'Buy bin bags' },
  ],
  ana: [
    { title: 'Zine layout: pages 9–16', status: 'completed', at: 9 },
    { title: 'Laundry', status: 'completed', at: 11 },
    { title: 'Reply to studio emails' },
    { title: 'Yoga at 18:00' },
  ],
  kate: [
    { title: 'Swim 30 lengths', status: 'completed', at: 7 },
    { title: 'Book the cottage train tickets', status: 'completed', at: 9 },
    { title: 'Finish the quarterly report', status: 'in_progress', at: 10 },
    { title: 'Call Mum' },
  ],
  sofia: [
    { title: 'Print the zine covers', status: 'completed', at: 10 },
    { title: 'Portfolio: two new pieces' },
    { title: 'Run 8k' },
  ],
  claire: [
    { title: 'School run', status: 'completed', at: 8 },
    { title: 'Budget review for work', status: 'in_progress', at: 9 },
    { title: 'Order flowers for Mia’s concert' },
    { title: 'Pilates' },
  ],
  mark: [
    { title: 'Gym before work', status: 'completed', at: 7 },
    { title: 'Fix the shed door' },
    { title: 'Pick Finn up from football' },
  ],
  margaret: [
    { title: 'Walk with Peter', status: 'completed', at: 9 },
    { title: 'Write the Christmas cards', status: 'in_progress', at: 11 },
    { title: 'Bake mince pies' },
  ],
  owen: [
    { title: 'Client call at 10:00', status: 'completed', at: 10 },
    { title: 'Dentist', status: 'skipped' },
    { title: 'Physio exercises' },
  ],
  tom: [
    { title: 'Book the 5-a-side pitch', status: 'completed', at: 8 },
    { title: 'Gym: legs', status: 'completed', at: 12 },
  ],
};

/** This week's intentions. `task` names an item in the person's plan. */
const WEEKS = {
  kate: [
    { label: 'Swim', task: 'Swim 30 lengths', targetCount: 3 },
    { label: 'Cottage train tickets', task: 'Book the cottage train tickets', targetCount: 1 },
  ],
};

/** Lists shared through the circle, by owner + name (made in friends.js). */
const LISTS = {
  zine: { owner: 'sofia', name: 'Riso zine #3: "Night Shifts"' },
  podcast: { owner: 'leo', name: 'Podcast: "Second Half"' },
};

/**
 * Who shares what. `subject` defaults to their day; `list` is a LISTS key;
 * `audience` is a group key (cast.GROUPS) or a person.
 * `follows`: follower → status. Pending follows also get an invitation.
 */
const SHARES = [
  { owner: 'leo', audience: { group: 'elm' }, detail: 'titles', follows: { ana: 'following', tom: 'following', nadia: 'muted', owen: 'pending' } },
  { owner: 'ana', audience: { group: 'elm' }, detail: 'progress', follows: { leo: 'following', tom: 'following', nadia: 'declined', owen: 'pending' } },
  { owner: 'kate', audience: { user: 'sofia' }, detail: 'titles', celebrate: true, follows: { sofia: 'following' } },
  { owner: 'kate', audience: { user: 'sofia' }, subject: 'weekly_intentions', detail: 'titles', celebrate: true, follows: { sofia: 'following' } },
  { owner: 'sofia', audience: { user: 'kate' }, subject: 'list', list: 'zine', detail: 'titles', celebrate: true, follows: { kate: 'following' } },
  { owner: 'leo', audience: { group: 'elm' }, subject: 'list', list: 'podcast', detail: 'progress', follows: { ana: 'following', tom: 'following' } },
  { owner: 'sofia', audience: { user: 'kate' }, detail: 'titles', follows: { kate: 'following' } },
  { owner: 'claire', audience: { user: 'mark' }, detail: 'titles', follows: { mark: 'following' } },
  { owner: 'mark', audience: { user: 'claire' }, detail: 'titles', follows: { claire: 'following' } },
  {
    owner: 'margaret',
    audience: { group: 'hughes' },
    detail: 'progress',
    follows: { peter: 'following', claire: 'following', kate: 'following', owen: 'pending', mark: 'pending' },
  },
  { owner: 'owen', audience: { user: 'kate' }, detail: 'titles', follows: { kate: 'following' } },
  { owner: 'tom', audience: { user: 'leo' }, detail: 'progress', celebrate: true, follows: { leo: 'following' } },
];

/** Celebrations that already happened today. `intention` is an index into WEEKS[owner]. */
const MOMENTS = [
  { owner: 'tom', kind: 'day_done', subject: 'daily_plan' },
  { owner: 'kate', kind: 'intention_met', subject: 'weekly_intentions', intention: 1 },
];

/** Today's encouragements. `task` names an item title in the recipient's plan; no task = the whole day. */
const ENCOURAGEMENTS = [
  { from: 'ana', to: 'leo', kind: 'cheer', emoji: '🔥', task: 'Morning run, 5k' },
  { from: 'tom', to: 'leo', kind: 'cheer', emoji: '👏' },
  { from: 'leo', to: 'ana', kind: 'cheer', emoji: '🎉' },
  { from: 'sofia', to: 'kate', kind: 'cheer', emoji: '💪', task: 'Swim 30 lengths' },
  { from: 'sofia', to: 'kate', kind: 'plan_note', text: 'Good luck with the report! Drinks after?' },
  { from: 'kate', to: 'sofia', kind: 'nudge', template: 'you_got_this' },
  { from: 'mark', to: 'claire', kind: 'plan_note', text: 'I’ll do the pickup, you go to Pilates.' },
  { from: 'claire', to: 'mark', kind: 'cheer', emoji: '❤️' },
  { from: 'kate', to: 'margaret', kind: 'cheer', emoji: '❤️' },
  { from: 'claire', to: 'margaret', kind: 'plan_note', text: 'Save me a mince pie!' },
  { from: 'kate', to: 'owen', kind: 'nudge', template: 'how_is_it_going' },
];

const VISIBLE = ['following', 'muted'];

/** True when `from` follows a live share of `to`'s (what the API checks before an encouragement). */
const follows = (from, to) => SHARES.some((s) => s.owner === to && VISIBLE.includes(s.follows[from]));

module.exports = { PLANS, WEEKS, LISTS, SHARES, MOMENTS, ENCOURAGEMENTS, follows };
