#!/usr/bin/env node
/**
 * backfillEventParents.js
 *
 * Lists created inside an event carry `List.parentList` so they live on the event
 * overview and are archived / deleted with it (docs/features/events.md). Lists made
 * inside an event before that field existed (guest lists, shared and private lists)
 * don't have it; this sets it from the event row that opens them.
 *
 * Usage (from backend/):
 *   node src/scripts/backfillEventParents.js           # dry run: counts only
 *   node src/scripts/backfillEventParents.js --apply   # write
 *
 * Safe to re-run.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const List = require('../models/List');
const Task = require('../models/Task');

async function main() {
  const apply = process.argv.includes('--apply');
  await mongoose.connect(process.env.MONGODB_URI);

  const events = await List.find({ type: 'event' }).select('_id');
  const links = await Task.find({ list: { $in: events.map((e) => e._id) }, subList: { $ne: null } }).select('list subList createdAt');
  const orphans = new Map(
    (await List.find({ _id: { $in: links.map((t) => t.subList) }, parentList: null }).select('_id createdAt')).map((l) => [
      String(l._id),
      l.createdAt,
    ])
  );
  // Only lists made inside the event: created together with the row that opens them.
  // An older list someone linked from an event row stays standalone (it would
  // otherwise be deleted with the event).
  const madeWithRow = (t) => {
    const created = orphans.get(String(t.subList));
    return created && Math.abs(new Date(t.createdAt) - new Date(created)) < 60 * 1000;
  };
  const byChild = new Map();
  for (const t of links) {
    if (madeWithRow(t) && !byChild.has(String(t.subList))) byChild.set(String(t.subList), t.list);
  }
  const updates = [...byChild].map(([id, parent]) => ({ id, parent }));

  console.log(`${updates.length} list(s) to attach to their event`);
  if (apply) {
    for (const u of updates) await List.updateOne({ _id: u.id }, { $set: { parentList: u.parent } });
    console.log(`Updated ${updates.length}`);
  } else {
    console.log('Dry run. Re-run with --apply to write.');
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
