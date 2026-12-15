require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Group = require('../models/Group');
const Task = require('../models/Task');
const Type = require('../models/Type');
const config = require('../config');

const shoppingItems = [
  'Milk',
  'Eggs',
  'Bread',
  'Butter',
  'Cheese',
  'Apples',
  'Bananas',
  'Chicken breast',
  'Pasta',
  'Tomato sauce',
];

async function seedShoppingList() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('Connected to MongoDB');

    // Get both users
    const users = await User.find().limit(2);
    if (users.length < 2) {
      console.error('Need at least 2 users. Please create users first.');
      process.exit(1);
    }

    const [user1, user2] = users;
    console.log(`Found users: ${user1.name}, ${user2.name}`);

    // Add each user to the other's contacts
    if (!user1.contacts.some(c => c.toString() === user2._id.toString())) {
      user1.contacts.push(user2._id);
      await user1.save();
      console.log(`Added ${user2.name} to ${user1.name}'s contacts`);
    }

    if (!user2.contacts.some(c => c.toString() === user1._id.toString())) {
      user2.contacts.push(user1._id);
      await user2.save();
      console.log(`Added ${user1.name} to ${user2.name}'s contacts`);
    }

    // Get the Shopping Item type
    let shoppingType = await Type.findOne({ name: 'Shopping Item' });
    if (!shoppingType) {
      shoppingType = await Type.create({ name: 'Shopping Item', format: 'checkbox' });
      console.log('Created Shopping Item type');
    }

    // Create the shopping list group
    let shoppingList = await Group.findOne({ name: 'Shopping Items' });
    if (!shoppingList) {
      shoppingList = await Group.create({
        name: 'Shopping Items',
        users: [user1._id, user2._id],
        admins: [user1._id],
        owner: user1._id,
      });
      console.log('Created Shopping Items group');

      // Add the group to both users
      user1.groups.push(shoppingList._id);
      user2.groups.push(shoppingList._id);
      await user1.save();
      await user2.save();
    } else {
      console.log('Shopping Items group already exists');
    }

    // Create shopping tasks
    const existingTasks = await Task.find({ group: shoppingList._id });
    if (existingTasks.length === 0) {
      for (const item of shoppingItems) {
        await Task.create({
          title: item,
          description: `Buy ${item} from the store`,
          type: shoppingType._id,
          owner: user1._id,
          assignees: [user1._id, user2._id],
          group: shoppingList._id,
          state: 'todo',
        });
        console.log(`Created task: ${item}`);
      }
    } else {
      console.log(`Shopping Items already has ${existingTasks.length} tasks`);
    }

    // Pin the shopping list to both users' homescreens
    if (!user1.pinnedLists) user1.pinnedLists = [];
    if (!user2.pinnedLists) user2.pinnedLists = [];

    if (!user1.pinnedLists.some(id => id.toString() === shoppingList._id.toString())) {
      user1.pinnedLists.push(shoppingList._id);
      await user1.save();
      console.log(`Pinned Shopping Items to ${user1.name}'s home screen`);
    }

    if (!user2.pinnedLists.some(id => id.toString() === shoppingList._id.toString())) {
      user2.pinnedLists.push(shoppingList._id);
      await user2.save();
      console.log(`Pinned Shopping Items to ${user2.name}'s home screen`);
    }

    console.log('\nSeeding complete!');
    console.log('Shopping Items created with 10 items');
    console.log('Both users have been added to the list');
    console.log('Shopping Items is pinned to both users\' home screens');
    console.log('Users are now contacts of each other');

    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
}

seedShoppingList();
