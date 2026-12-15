/**
 * Migration: Rename Shopping Lists to Messages
 *
 * This migration updates existing List documents that have "shopping" in their name
 * to be named "Messages" instead.
 *
 * Run: node src/migrations/003-rename-shopping-lists-to-messages.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const config = require('../config');

async function migrate() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('Connected to MongoDB');

    const List = require('../models/List');

    // Find all lists with "shopping" in the name (case insensitive)
    const listsToUpdate = await List.find({
      name: /shopping/i,
    });

    console.log(`Found ${listsToUpdate.length} lists with "shopping" in the name`);

    let updatedCount = 0;
    for (const list of listsToUpdate) {
      const oldName = list.name;
      // Replace "shopping list" or "Shopping List" etc. with "Messages"
      list.name = list.name.replace(/shopping\s*list/i, 'Messages').replace(/shopping/i, 'Messages');
      await list.save();
      console.log(`Updated: "${oldName}" → "${list.name}"`);
      updatedCount++;
    }

    console.log(`\nMigration complete! Updated ${updatedCount} lists.`);
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
