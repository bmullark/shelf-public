const Task = require('../models/Task');

const MAX_GUESTS_PER_REQUEST = 500;

/** The task fields a synced guest row sets. A reply checks the guest off. */
const guestFields = (row) => {
  const answered = row.status !== 'pending';
  const attending = row.status === 'yes';
  return {
    title: row.name.trim(),
    state: answered ? 'done' : 'todo',
    'rsvp.status': row.status,
    'rsvp.party': row.party?.trim() || '',
    'rsvp.dayAfter': attending && Boolean(row.dayAfter),
    'rsvp.dietary': attending ? row.dietary?.trim() || '' : '',
    'rsvp.note': row.note?.trim() || '',
    'rsvp.respondedAt': answered && row.respondedAt ? new Date(row.respondedAt) : null,
  };
};

/** Keeps the last row for each externalId, so one request can't upsert a guest twice. */
const dedupeByExternalId = (rows) =>
  [...new Map(rows.map((r) => [r.externalId.trim(), { ...r, externalId: r.externalId.trim() }])).values()];

const readPath = (doc, path) => path.split('.').reduce((v, key) => (v == null ? v : v[key]), doc);

const sameValue = (a, b) => {
  if (a instanceof Date || b instanceof Date) {
    return (a ? new Date(a).getTime() : null) === (b ? new Date(b).getTime() : null);
  }
  return (a ?? null) === (b ?? null);
};

/** Whether writing `fields` would change `existing`. */
const guestChanged = (existing, fields) =>
  Object.entries(fields).some(([path, value]) => !sameValue(readPath(existing, path), value));

/**
 * Creates or updates one task per guest on `listId`, matched on
 * `rsvp.externalId`. Safe to repeat: rows that match what's stored aren't
 * written. Guests missing from `rows` are left alone.
 */
const upsertGuests = async ({ listId, ownerId, rows }) => {
  const unique = dedupeByExternalId(rows);
  if (unique.length === 0) return { received: 0, created: 0, updated: 0, unchanged: 0 };

  const existing = await Task.find({ list: listId, 'rsvp.externalId': { $in: unique.map((r) => r.externalId) } })
    .select('title state rsvp')
    .lean();
  const byExternalId = new Map(existing.map((t) => [t.rsvp.externalId, t]));

  let created = 0;
  let updated = 0;
  const ops = [];
  for (const row of unique) {
    const fields = guestFields(row);
    const current = byExternalId.get(row.externalId);
    if (!current) {
      created += 1;
      ops.push({
        updateOne: {
          filter: { list: listId, 'rsvp.externalId': row.externalId },
          update: { $set: fields, $setOnInsert: { owner: ownerId } },
          upsert: true,
        },
      });
    } else if (guestChanged(current, fields)) {
      updated += 1;
      ops.push({ updateOne: { filter: { _id: current._id }, update: { $set: fields } } });
    }
  }

  if (ops.length > 0) await Task.bulkWrite(ops, { ordered: false });
  return { received: unique.length, created, updated, unchanged: unique.length - created - updated };
};

module.exports = { MAX_GUESTS_PER_REQUEST, guestFields, guestChanged, dedupeByExternalId, upsertGuests };
