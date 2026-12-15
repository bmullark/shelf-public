#!/usr/bin/env node
/**
 * backfill-exercise-muscle-groups.js
 *
 * Populates structured `metadata.workout.muscleGroups[]` (and `equipment`) on
 * existing exercise-template Tasks, which previously only carried muscle group
 * as prose in the `description`. The exercise-bank picker filters on the
 * structured fields, so this makes the pre-existing bank filterable. Also
 * migrates any legacy singular `muscleGroup` into the `muscleGroups` array.
 *
 * Usage:
 *   node src/scripts/backfill-exercise-muscle-groups.js [userEmail]
 *
 * With no email, backfills every exercise template. Safe to re-run — templates
 * that already have structured muscle groups are left untouched.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Type = require('../models/Type');
const Task = require('../models/Task');
const User = require('../models/User');
const { inferMuscleGroups } = require('../config/muscleGroups');

/** Mirror of the shared `parseEquipment` — pull "… Equipment: barbell." out of prose. */
function parseEquipment(description) {
  if (!description) return null;
  const match = description.match(/Equipment:\s*([^.]+)\./i);
  return match ? match[1].trim() : null;
}

async function main() {
  const userEmail = process.argv[2];

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ Connected to MongoDB\n');

  const exerciseType = await Type.findOne({ name: 'exercise' });
  if (!exerciseType) {
    console.error('❌ No "exercise" type found — nothing to backfill.');
    process.exit(1);
  }

  const query = { type: exerciseType._id, isTemplate: true };
  if (userEmail) {
    const user = await User.findOne({ email: userEmail });
    if (!user) {
      console.error(`❌ No user found with email: ${userEmail}`);
      process.exit(1);
    }
    query.owner = user._id;
    console.log(`👤 Scoping to ${user.email}\n`);
  }

  const exercises = await Task.find(query);
  console.log(`Found ${exercises.length} exercise templates\n`);

  let updated = 0;
  let skipped = 0;
  for (const ex of exercises) {
    const workout = { ...(ex.metadata?.workout || {}) };
    let changed = false;

    if (!Array.isArray(workout.muscleGroups) || workout.muscleGroups.length === 0) {
      // Fold any legacy singular value in, then infer from text.
      const inferred = inferMuscleGroups(ex.title, ex.description);
      const groups = Array.from(
        new Set([
          ...(workout.muscleGroup ? [String(workout.muscleGroup).toLowerCase()] : []),
          ...inferred,
        ])
      );
      if (groups.length > 0) {
        workout.muscleGroups = groups;
        delete workout.muscleGroup; // migrate off the deprecated singular field
        changed = true;
      }
    }
    if (!workout.equipment) {
      const equipment = parseEquipment(ex.description);
      if (equipment) {
        workout.equipment = equipment;
        changed = true;
      }
    }

    if (changed) {
      ex.metadata = { ...(ex.metadata || {}), workout };
      ex.markModified('metadata');
      await ex.save();
      updated += 1;
      console.log(
        `  ✓ ${ex.title} → ${(workout.muscleGroups || []).join(', ') || '—'} / ${workout.equipment || '—'}`
      );
    } else {
      skipped += 1;
    }
  }

  console.log(`\nDone. Updated ${updated}, skipped ${skipped}.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
