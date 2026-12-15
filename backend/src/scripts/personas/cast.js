// The persona cast (docs/development/personas.md). One pool of invented people,
// shared across personas so overlaps are visible: Owen is a housemate, a Hughes
// son, a 5-a-side player and one of Dana's clients.

const person = (key, name, age, extra = {}) => ({
  key,
  name,
  email: `${key}@example.com`,
  age,
  ...extra,
});

const PEOPLE = Object.fromEntries(
  [
    person('dana', 'Dana Kerr', 38, { role: 'coach' }),

    person('leo', 'Leo Park', 29),
    person('ana', 'Ana Ruiz', 27),
    person('tom', 'Tom Becker', 31),
    person('nadia', 'Nadia Haddad', 26),
    person('owen', 'Owen Hughes', 31),

    person('claire', 'Claire Brennan', 39),
    person('mark', 'Mark Brennan', 41),
    person('mia', 'Mia Brennan', 13, { child: true }),
    person('finn', 'Finn Brennan', 10, { child: true }),

    person('margaret', 'Margaret Hughes', 68),
    person('peter', 'Peter Hughes', 69),
    person('kate', 'Kate Hughes', 35),

    person('sofia', 'Sofia Marin', 34),
    person('kwame', 'Kwame Mensah', 33),
    person('rachel', 'Rachel Stein', 35),

    person('jamal', 'Jamal Price', 30),
    person('ben', 'Ben Carter', 36),
    person('luca', 'Luca Romano', 28),
    person('sven', 'Sven Olsen', 40),

    person('grace', 'Grace Liu', 45),
    person('hamid', 'Hamid Karimi', 52),
    person('elena', 'Elena Petrova', 29),
  ].map((p) => [p.key, p])
);

/** Clients with no account: an open invite and an archived former client. */
const OFFLINE_CLIENTS = {
  george: { key: 'george', name: 'George Adeyemi', email: 'george@example.com' },
  ines: { key: 'ines', name: 'Inês Duarte', email: 'ines@example.com' },
};

/** Groups by member key. Admins are a subset of members. */
const GROUPS = {
  elm: {
    name: '12 Elm Street',
    type: 'household',
    owner: 'leo',
    members: ['leo', 'ana', 'tom', 'nadia', 'owen'],
    admins: ['leo', 'ana', 'tom', 'nadia', 'owen'],
  },
  brennans: {
    name: 'The Brennans',
    type: 'family',
    owner: 'claire',
    members: ['claire', 'mark', 'mia', 'finn'],
    admins: ['claire', 'mark'],
  },
  hughes: {
    name: 'Hughes family',
    type: 'family',
    owner: 'margaret',
    members: ['margaret', 'peter', 'claire', 'kate', 'owen', 'mark'],
    admins: ['margaret', 'peter'],
  },
  weekenders: {
    name: 'The Weekenders',
    type: 'friends',
    owner: 'kate',
    members: ['kate', 'leo', 'ana', 'sofia', 'kwame', 'rachel'],
    admins: ['kate', 'sofia'],
  },
  football: {
    name: 'Thursday 5-a-side',
    type: 'friends',
    owner: 'tom',
    members: ['tom', 'mark', 'kwame', 'owen', 'leo', 'jamal', 'ben', 'luca', 'sven'],
    admins: ['tom'],
  },
};

const PERSONA_EMAILS = [...Object.values(PEOPLE), ...Object.values(OFFLINE_CLIENTS)].map((p) => p.email);

module.exports = { PEOPLE, OFFLINE_CLIENTS, GROUPS, PERSONA_EMAILS };
