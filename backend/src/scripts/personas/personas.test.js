const { PEOPLE, OFFLINE_CLIENTS, GROUPS, PERSONA_EMAILS } = require('./cast');
const { PROGRAMMES, CLIENTS, CLIENT_NOTES, sessionOffsets } = require('./trainerData');
const { rota } = require('./rota');
const { nextThursdays } = require('./friends');
const { daysToChristmasEve } = require('./extendedFamily');
const { SHOWCASE_EMAILS } = require('../showcase/data');

const NOW = new Date('2026-12-02T15:30:00Z'); // a Wednesday

describe('persona cast', () => {
  it('uses unique example.com addresses that do not clash with the showcase', () => {
    expect(PERSONA_EMAILS.every((e) => e.endsWith('@example.com'))).toBe(true);
    expect(new Set(PERSONA_EMAILS).size).toBe(PERSONA_EMAILS.length);
    expect(PERSONA_EMAILS.filter((e) => SHOWCASE_EMAILS.includes(e))).toEqual([]);
  });

  it('builds groups from known people, with admins among the members', () => {
    for (const g of Object.values(GROUPS)) {
      expect(g.members.every((k) => PEOPLE[k])).toBe(true);
      expect(g.admins.every((k) => g.members.includes(k))).toBe(true);
      expect(g.members).toContain(g.owner);
    }
  });

  it('overlaps people across personas', () => {
    const groupsOf = (key) => Object.values(GROUPS).filter((g) => g.members.includes(key)).length;
    const clients = new Set(CLIENTS.map((c) => c.key));
    expect(groupsOf('owen')).toBe(3);
    expect(clients.has('owen')).toBe(true);
    expect(groupsOf('claire')).toBe(2);
    expect(GROUPS.brennans.admins).toEqual(['claire', 'mark']);
  });

  it('puts the older generation in their late 60s and their children in their 30s', () => {
    expect([PEOPLE.margaret.age, PEOPLE.peter.age].every((a) => a >= 65 && a < 70)).toBe(true);
    expect(['claire', 'kate', 'owen'].every((k) => PEOPLE[k].age >= 30 && PEOPLE[k].age < 40)).toBe(true);
  });
});

describe('trainer data', () => {
  it('has 15 clients, each with a programme and a person or offline record', () => {
    expect(CLIENTS).toHaveLength(15);
    for (const c of CLIENTS) {
      expect(PROGRAMMES[c.programme]).toBeDefined();
      expect(PEOPLE[c.key] ?? OFFLINE_CLIENTS[c.key]).toBeDefined();
      if ((c.status ?? 'active') === 'active') expect(PEOPLE[c.key]).toBeDefined();
    }
    expect(Object.keys(CLIENT_NOTES).every((k) => CLIENTS.some((c) => c.key === k))).toBe(true);
  });

  it('finds session days within the window (ISO weekdays)', () => {
    expect(sessionOffsets({ days: [3] }, NOW, -7, 7)).toEqual([-7, 0, 7]);
    expect(sessionOffsets({ days: [1, 5] }, NOW, 0, 6)).toEqual([2, 5]);
  });
});

describe('rota', () => {
  it('starts chore i with person i, wrapping round, and assigns only them', () => {
    expect(rota(['a', 'b', 'c'], 4)).toEqual({
      rotation: { members: ['a', 'b', 'c'], turn: 1 },
      assignees: ['b'],
      assigneeStatus: { b: 'accepted' },
    });
  });

  it('takes people or ids', () => {
    expect(rota([{ _id: 'x' }, { _id: 'y' }]).rotation.members).toEqual(['x', 'y']);
  });
});

describe('dates', () => {
  it('finds the coming Thursdays', () => {
    expect(nextThursdays(NOW, 3)).toEqual([1, 8, 15]);
  });

  it('anchors Christmas to 24 December', () => {
    expect(daysToChristmasEve(NOW)).toBe(22);
    expect(daysToChristmasEve(new Date('2026-12-26T10:00:00Z'))).toBe(363);
  });
});

describe('kitties', () => {
  const { KITTIES, shares } = require('./kitty');
  const { netBalances, simplifyDebts } = require('../../utils/ledger');

  it.each(Object.entries(KITTIES))('%s: only members pay or share, and every split adds up', (groupKey, kitty) => {
    const members = GROUPS[groupKey].members;
    for (const e of kitty.expenses) {
      const split = shares(e, members);
      expect([e.paidBy, ...split.map((s) => s.key)].every((k) => members.includes(k))).toBe(true);
      expect(split.reduce((n, s) => n + s.owed, 0)).toBe(e.amount);
    }
    expect(kitty.settlements.every((s) => members.includes(s.from) && members.includes(s.to))).toBe(true);
  });

  it.each(Object.entries(KITTIES))('%s: still has something to settle, so the kitty has a story', (groupKey, kitty) => {
    const asLedger = {
      expenses: kitty.expenses.map((e) => ({ paidBy: e.paidBy, amount: e.amount, participants: shares(e, GROUPS[groupKey].members).map((s) => ({ user: s.key, owed: s.owed })) })),
      settlements: kitty.settlements,
    };
    expect(simplifyDebts(netBalances(asLedger.expenses, asLedger.settlements)).length).toBeGreaterThan(0);
  });
});

describe('circle examples', () => {
  const { PLANS, WEEKS, LISTS, SHARES, MOMENTS, ENCOURAGEMENTS, follows } = require('./circleData');
  const { CHEER_EMOJIS, NUDGE_TEMPLATES } = require('../../models/Encouragement');

  it('shares only with people in the audience, who are known personas', () => {
    for (const s of SHARES) {
      const audience = s.audience.group ? GROUPS[s.audience.group].members : [s.audience.user];
      expect(PEOPLE[s.owner]).toBeDefined();
      expect(Object.keys(s.follows).every((k) => audience.includes(k) && k !== s.owner)).toBe(true);
    }
  });

  it('leaves someone with pending invitations to accept', () => {
    const pending = SHARES.flatMap((s) => Object.entries(s.follows).filter(([, st]) => st === 'pending').map(([k]) => k));
    expect(pending).toContain('owen');
  });

  it('only encourages people the sender follows, on items in their plan', () => {
    for (const e of ENCOURAGEMENTS) {
      expect(follows(e.from, e.to)).toBe(true);
      if (e.task) expect(PLANS[e.to].map((i) => i.title)).toContain(e.task);
      if (e.kind === 'cheer') expect(CHEER_EMOJIS).toContain(e.emoji);
      if (e.kind === 'nudge') expect(NUDGE_TEMPLATES).toContain(e.template);
      if (e.kind === 'plan_note') expect(e.text.length).toBeLessThanOrEqual(280);
    }
  });

  it('keeps the one-cheer-per-target and one-nudge-per-day rules', () => {
    const cheerKeys = ENCOURAGEMENTS.filter((e) => e.kind === 'cheer').map((e) => `${e.from}>${e.to}:${e.task ?? 'day'}`);
    const nudgeKeys = ENCOURAGEMENTS.filter((e) => e.kind === 'nudge').map((e) => `${e.from}>${e.to}`);
    expect(new Set(cheerKeys).size).toBe(cheerKeys.length);
    expect(new Set(nudgeKeys).size).toBe(nudgeKeys.length);
  });

  it('gives everyone who shares a plan for today, with a hidden and a skipped item somewhere', () => {
    expect(SHARES.every((s) => PLANS[s.owner]?.length)).toBe(true);
    const items = Object.values(PLANS).flat();
    expect(items.some((i) => i.hiddenFromCircle)).toBe(true);
    expect(items.some((i) => i.status === 'skipped')).toBe(true);
  });

  it('shares lists their owner made, and weeks built from items on their plan', () => {
    for (const s of SHARES.filter((x) => x.subject === 'list')) expect(LISTS[s.list].owner).toBe(s.owner);
    for (const [key, intents] of Object.entries(WEEKS)) {
      expect(intents.every((i) => PLANS[key].some((p) => p.title === i.task))).toBe(true);
    }
  });

  it('celebrates only through a share that opted in, on a real intention', () => {
    for (const m of MOMENTS) {
      expect(SHARES.some((s) => s.owner === m.owner && (s.subject || 'daily_plan') === m.subject && s.celebrate)).toBe(true);
      if (m.intention !== undefined) expect(WEEKS[m.owner][m.intention]).toBeDefined();
      if (m.kind === 'day_done') expect(PLANS[m.owner].every((i) => i.status === 'completed' || i.status === 'skipped' || i.hiddenFromCircle)).toBe(true);
    }
  });
});
