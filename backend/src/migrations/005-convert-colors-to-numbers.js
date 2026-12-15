/**
 * Migration: Convert List Colors from Hex to Numbers
 *
 * This migration converts existing color hex codes to color indexes (1-5).
 *
 * Run: node src/migrations/005-convert-colors-to-numbers.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const config = require('../config');

// Color mapping from hex to index
const COLOR_HEX_TO_INDEX = {
  '#e0f0e4': 1, // soft green
  '#fef3e0': 2, // soft yellow
  '#e8f0ff': 3, // soft blue
  '#ffe8f0': 4, // soft pink
  '#f0e8ff': 5, // soft purple
};

async function migrate() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('Connected to MongoDB');

    const List = require('../models/List');

    // Find all lists with string color values
    const allLists = await List.find({});

    console.log(`Found ${allLists.length} total lists`);

    let updatedCount = 0;
    for (const list of allLists) {
      // If color is a string (hex code), convert it to a number
      if (typeof list.color === 'string') {
        const colorIndex = COLOR_HEX_TO_INDEX[list.color] || 1; // default to 1 if unknown hex
        list.color = colorIndex;
        await list.save();
        console.log(`Converted "${list.name}": ${COLOR_HEX_TO_INDEX[list.color] ? `"${list.color}" (old)` : 'unknown hex'} → ${colorIndex}`);
        updatedCount++;
      } else if (typeof list.color === 'number') {
        console.log(`Skipped "${list.name}": already a number (${list.color})`);
      } else {
        // No color field, set to default
        list.color = 1;
        await list.save();
        console.log(`Set default color for "${list.name}": → 1`);
        updatedCount++;
      }
    }

    console.log(`\nMigration complete! Updated ${updatedCount} lists.`);
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrate();
