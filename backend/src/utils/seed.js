require('dotenv').config();
const mongoose = require('mongoose');
const Type = require('../models/Type');
const config = require('../config');

const defaultTypes = [
  { name: 'General', format: 'checkbox' },
  { name: 'Shopping Item', format: 'checkbox' },
  { name: 'Bill to Pay', format: 'checkbox' },
  { name: 'Exercise', format: 'timed-event' },
  { name: 'Chore', format: 'checkbox' },
  { name: 'Appointment', format: 'timed-event' },
];

async function seed() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('Connected to MongoDB');

    for (const type of defaultTypes) {
      await Type.findOneAndUpdate(
        { name: type.name },
        type,
        { upsert: true, new: true }
      );
      console.log(`Seeded type: ${type.name}`);
    }

    console.log('Seeding complete!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
}

seed();
