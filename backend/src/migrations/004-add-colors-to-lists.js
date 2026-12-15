/**
 * Migration: Add Colors to Lists
 *
 * This migration adds color field to all existing List documents
 * by randomly assigning one of the predefined colors.
 *
 * Run: node src/migrations/004-add-colors-to-lists.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const config = require('../config');
const { getRandomListColor } = require('../config/listColors');

async function migrate() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('Connected to MongoDB');

    const List = require('../models/List');

    // Find all lists without a color field
    const listsToUpdate = await List.find({
      $or: [
        { color: { $exists: false } },
        { color: null },
        { color: '' },
      ],
    });

    console.log(`Found ${listsToUpdate.length} lists without colors`);

    let updatedCount = 0;
    for (const list of listsToUpdate) {
      list.color = getRandomListColor();
      await list.save();
      console.log(`Assigned color ${list.color} to list: "${list.name}"`);
      updatedCount++;
    }

    console.log(`\nMigration complete! Updated ${updatedCount} lists with colors.`);
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
