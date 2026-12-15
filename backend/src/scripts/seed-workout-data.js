/**
 * Script to seed workout type and exercise tasks
 *
 * This script:
 * 1. Creates a "workout" task type with format "workout-list"
 * 2. Creates an "exercise" task type with format "checkbox"
 * 3. Creates 10 exercise tasks
 *
 * Run: node src/scripts/seed-workout-data.js
 */

require('dotenv').config();
const mongoose = require('mongoose');
const config = require('../config');
const Type = require('../models/Type');
const Task = require('../models/Task');
const User = require('../models/User');

const exercises = [
  {
    title: 'Push-ups',
    description: 'Standard push-ups for chest and triceps',
    metadata: { sets: 3, reps: 15 },
  },
  {
    title: 'Pull-ups',
    description: 'Pull-ups for back and biceps',
    metadata: { sets: 3, reps: 10 },
  },
  {
    title: 'Squats',
    description: 'Bodyweight squats for legs',
    metadata: { sets: 3, reps: 20 },
  },
  {
    title: 'Lunges',
    description: 'Walking lunges for legs and glutes',
    metadata: { sets: 3, reps: 12 },
  },
  {
    title: 'Plank',
    description: 'Core strengthening plank hold',
    metadata: { duration: 60 },
  },
  {
    title: 'Bench Press',
    description: 'Barbell bench press for chest',
    metadata: { sets: 4, reps: 8, weight: 135 },
  },
  {
    title: 'Deadlifts',
    description: 'Barbell deadlifts for full body',
    metadata: { sets: 4, reps: 6, weight: 225 },
  },
  {
    title: 'Bicep Curls',
    description: 'Dumbbell bicep curls',
    metadata: { sets: 3, reps: 12, weight: 25 },
  },
  {
    title: 'Tricep Dips',
    description: 'Bodyweight tricep dips',
    metadata: { sets: 3, reps: 15 },
  },
  {
    title: 'Running',
    description: '5K run for cardio',
    metadata: { duration: 30 },
  },
];

async function seed() {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('Connected to MongoDB');

    // Step 1: Create workout type
    console.log('\n--- Step 1: Creating workout type ---');
    let workoutType = await Type.findOne({ name: 'workout' });
    if (!workoutType) {
      workoutType = await Type.create({
        name: 'workout',
        format: 'workout-list',
      });
      console.log('Created workout type:', workoutType);
    } else {
      console.log('Workout type already exists:', workoutType);
    }

    // Step 2: Create exercise type
    console.log('\n--- Step 2: Creating exercise type ---');
    let exerciseType = await Type.findOne({ name: 'exercise' });
    if (!exerciseType) {
      exerciseType = await Type.create({
        name: 'exercise',
        format: 'checkbox',
      });
      console.log('Created exercise type:', exerciseType);
    } else {
      console.log('Exercise type already exists:', exerciseType);
    }

    // Step 3: Get first user (or create a system user for exercises)
    console.log('\n--- Step 3: Getting user for exercise ownership ---');
    let systemUser = await User.findOne();
    if (!systemUser) {
      console.log('No users found. Please create a user first.');
      process.exit(1);
    }
    console.log('Using user:', systemUser.name, systemUser.email);

    // Step 4: Create exercise tasks
    console.log('\n--- Step 4: Creating exercise tasks ---');
    const createdExercises = [];

    for (const exercise of exercises) {
      // Check if exercise already exists
      const existing = await Task.findOne({
        title: exercise.title,
        type: exerciseType._id,
        isTemplate: true,
      });

      if (!existing) {
        const task = await Task.create({
          title: exercise.title,
          description: exercise.description,
          type: exerciseType._id,
          owner: systemUser._id,
          isTemplate: true, // Mark as template so it can be reused
          metadata: exercise.metadata,
          state: 'todo',
        });
        createdExercises.push(task);
        console.log(`Created exercise: ${task.title}`);
      } else {
        createdExercises.push(existing);
        console.log(`Exercise already exists: ${existing.title}`);
      }
    }

    console.log('\n--- Seed Complete ---');
    console.log(`Workout type: ${workoutType.name} (${workoutType.format})`);
    console.log(`Exercise type: ${exerciseType.name} (${exerciseType.format})`);
    console.log(`Created/Found ${createdExercises.length} exercise tasks`);

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seed();
