#!/usr/bin/env node
/**
 * foldLearningIntoHobby.js
 *
 * `learning` lists are folded into `hobby` (docs/features/task-list-system.md#types):
 * hobby lists now offer practice sessions, and the app no longer offers `learning`
 * when creating a list. This converts the stored type on existing lists.
 *
 * Usage (from backend/):
 *   node src/scripts/foldLearningIntoHobby.js           # dry run: counts only
 *   node src/scripts/foldLearningIntoHobby.js --apply   # write
 *
 * Safe to re-run.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const List = require('../models/List');

async function main() {
  const apply = process.argv.includes('--apply');
  await mongoose.connect(process.env.MONGODB_URI);

  const count = await List.countDocuments({ type: 'learning' });
  console.log(`${count} learning list(s) to fold into hobby`);
  if (apply && count > 0) {
    const result = await List.updateMany({ type: 'learning' }, { $set: { type: 'hobby' } });
    console.log(`Updated ${result.modifiedCount}`);
  } else if (!apply) {
    console.log('Dry run. Re-run with --apply to write.');
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
