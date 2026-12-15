/**
 * Migration: Add Default Todo Lists
 *
 * This migration:
 * 1. Creates default "To Do" lists for existing users who don't have one
 * 2. Updates user.defaultTodoList reference
 *
 * Run: node src/migrations/002-add-default-todo-lists.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const config = require('../config');

// Import models
const User = require('../models/User');
const List = require('../models/List');

async function migrate() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('Connected to MongoDB');

    console.log('\n--- Adding Default Todo Lists ---');
    const users = await User.find({ defaultTodoList: { $exists: false } });
    console.log(`Found ${users.length} users without default todo list`);

    let created = 0;

    for (const user of users) {
      // Check if user already has a todo list we can use
      let todoList = await List.findOne({
        owner: user._id,
        type: 'standard',
        isDefault: true,
      });

      if (!todoList) {
        // Create default "To Do" list
        todoList = await List.create({
          name: 'To Do',
          type: 'standard',
          owner: user._id,
          members: [user._id],
          admins: [user._id],
          isDefault: true,
          settings: {
            allowMemberAdd: false,
            autoResetOnComplete: false,
            trackHistory: false,
          },
        });
        console.log(`Created default todo list for: ${user.name}`);
        created++;
      }

      // Update user reference
      user.defaultTodoList = todoList._id;

      // Add to lists if not already there
      if (!user.lists.some(l => l.toString() === todoList._id.toString())) {
        user.lists.push(todoList._id);
      }

      await user.save();
      console.log(`Updated user: ${user.name}`);
    }

    console.log('\n--- Migration Complete ---');
    console.log(`Created ${created} new todo lists`);
    console.log(`Updated ${users.length} users`);

    process.exit(0);
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }
}

migrate();
