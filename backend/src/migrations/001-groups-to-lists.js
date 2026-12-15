/**
 * Migration: Convert Groups to Lists
 *
 * This migration:
 * 1. Creates List documents from existing Group documents
 * 2. Updates Task documents to reference List instead of Group
 * 3. Updates User documents to reference Lists
 * 4. Creates default messages lists for users who don't have one
 *
 * Run: node src/migrations/001-groups-to-lists.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const config = require('../config');

// Import models
const User = require('../models/User');
const Group = require('../models/Group');
const Task = require('../models/Task');
const List = require('../models/List');

async function migrate() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('Connected to MongoDB');

    // Step 1: Migrate Groups to Lists
    console.log('\n--- Step 1: Migrating Groups to Lists ---');
    const groups = await Group.find();
    console.log(`Found ${groups.length} groups to migrate`);

    const groupToListMap = new Map();

    for (const group of groups) {
      // Check if a List with same name and owner already exists
      let list = await List.findOne({
        name: group.name,
        owner: group.owner,
      });

      if (!list) {
        // Determine list type based on name
        let listType = 'standard';
        const nameLower = group.name.toLowerCase();
        if (nameLower.includes('shopping') || nameLower.includes('grocery')) {
          listType = 'shopping';
        } else if (nameLower.includes('workout') || nameLower.includes('exercise')) {
          listType = 'workout';
        }

        list = await List.create({
          name: group.name,
          type: listType,
          owner: group.owner,
          members: group.users || [],
          admins: group.admins || [],
          isDefault: false,
          settings: {
            allowMemberAdd: true,
            autoResetOnComplete: listType === 'shopping',
            trackHistory: true,
          },
          createdAt: group.createdAt,
          updatedAt: group.updatedAt,
        });
        console.log(`Created List: ${list.name} (${listType})`);
      } else {
        console.log(`List already exists: ${list.name}`);
      }

      groupToListMap.set(group._id.toString(), list._id);
    }

    // Step 2: Update Tasks to reference Lists
    console.log('\n--- Step 2: Updating Tasks to reference Lists ---');
    const tasks = await Task.find({ group: { $exists: true, $ne: null } });
    console.log(`Found ${tasks.length} tasks with groups`);

    for (const task of tasks) {
      if (task.group) {
        const listId = groupToListMap.get(task.group.toString());
        if (listId) {
          task.list = listId;
          // Initialize new fields with defaults
          if (!task.schedule) {
            task.schedule = { type: 'none' };
          }
          if (task.recurring && task.recurring !== null) {
            // Migrate old recurring field to new schedule
            task.schedule.type = task.recurring;
          }
          await task.save();
          console.log(`Updated task: ${task.title}`);
        }
      }
    }

    // Step 3: Update Users
    console.log('\n--- Step 3: Updating Users ---');
    const users = await User.find();
    console.log(`Found ${users.length} users to update`);

    for (const user of users) {
      // Convert group references to list references
      const newLists = [];
      const newPinnedLists = [];

      for (const groupId of user.groups || []) {
        const listId = groupToListMap.get(groupId.toString());
        if (listId) {
          newLists.push(listId);
        }
      }

      for (const groupId of user.pinnedLists || []) {
        const listId = groupToListMap.get(groupId.toString());
        if (listId) {
          newPinnedLists.push(listId);
        }
      }

      user.lists = [...new Set([...user.lists.map(l => l.toString()), ...newLists.map(l => l.toString())])].map(id => new mongoose.Types.ObjectId(id));
      user.pinnedLists = [...new Set(newPinnedLists.map(l => l.toString()))].map(id => new mongoose.Types.ObjectId(id));

      // Create default messages list if user doesn't have one
      if (!user.defaultShoppingList) {
        let defaultList = await List.findOne({
          owner: user._id,
          type: 'shopping',
          isDefault: true,
        });

        if (!defaultList) {
          defaultList = await List.create({
            name: 'Messages',
            type: 'shopping',
            owner: user._id,
            members: [user._id],
            admins: [user._id],
            isDefault: true,
            settings: {
              allowMemberAdd: true,
              autoResetOnComplete: false,
              trackHistory: true,
            },
          });
          console.log(`Created default messages list for: ${user.name}`);
        }

        user.defaultShoppingList = defaultList._id;
        if (!user.lists.some(l => l.toString() === defaultList._id.toString())) {
          user.lists.push(defaultList._id);
        }
        if (!user.pinnedLists.some(l => l.toString() === defaultList._id.toString())) {
          user.pinnedLists.push(defaultList._id);
        }
      }

      await user.save();
      console.log(`Updated user: ${user.name}`);
    }

    console.log('\n--- Migration Complete ---');
    console.log(`Migrated ${groups.length} groups to lists`);
    console.log(`Updated ${tasks.length} tasks`);
    console.log(`Updated ${users.length} users`);

    process.exit(0);
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }
}

migrate();
