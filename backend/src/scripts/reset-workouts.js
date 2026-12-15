#!/usr/bin/env node
/**
 * reset-workouts.js
 *
 * Deletes all workout lists and their associated tasks for a given user,
 * then re-runs seed-exercise-bank to create fresh programs.
 *
 * Usage:
 *   node src/scripts/reset-workouts.js <userEmail>
 */

require('dotenv').config();
const mongoose = require('mongoose');
const List = require('../models/List');
const Task = require('../models/Task');
const User = require('../models/User');

async function main() {
  const userEmail = process.argv[2];
  if (!userEmail) {
    console.error('Usage: node src/scripts/reset-workouts.js <userEmail>');
    process.exit(1);
  }

  const config = require('../config');
  await mongoose.connect(config.mongoUri);
  console.log('Connected to MongoDB');

  const user = await User.findOne({ email: userEmail });
  if (!user) {
    console.error(`User not found: ${userEmail}`);
    process.exit(1);
  }

  console.log(`\nDeleting workout data for: ${user.name} (${user.email})`);

  // Find all workout-type lists owned by this user
  const workoutLists = await List.find({ owner: user._id, type: 'workout' });
  console.log(`Found ${workoutLists.length} workout list(s)`);

  for (const list of workoutLists) {
    console.log(`  Deleting list: "${list.name}"`);

    // Delete all tasks that belong to this list
    const deletedTasks = await Task.deleteMany({ list: list._id });
    console.log(`    Deleted ${deletedTasks.deletedCount} task(s)`);

    // Delete the list itself
    await List.deleteOne({ _id: list._id });
  }

  // Also delete any exercise template tasks owned by this user
  const deletedTemplates = await Task.deleteMany({ owner: user._id, isTemplate: true });
  if (deletedTemplates.deletedCount > 0) {
    console.log(`Deleted ${deletedTemplates.deletedCount} exercise template(s)`);
  }

  console.log('\nAll workout data removed.');
  console.log('\nNext step: run the seed script to create fresh programs:');
  console.log(`  node src/scripts/seed-exercise-bank.js ${userEmail}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
