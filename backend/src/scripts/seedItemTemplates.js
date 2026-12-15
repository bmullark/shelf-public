const mongoose = require('mongoose');
const config = require('../config');
const ItemTemplate = require('../models/ItemTemplate');
const User = require('../models/User');

// Connect to database
mongoose.connect(config.mongoUri);

const seedTemplates = async () => {
  try {
    console.log('Seeding item templates...');

    // Find or create a system user for public templates
    let systemUser = await User.findOne({ email: 'system@indykitty.com' });
    if (!systemUser) {
      systemUser = await User.create({
        name: 'System',
        email: 'system@indykitty.com',
        password: 'not-used',
      });
    }

    const templates = [
      // Exercise templates
      {
        title: 'Bench Press',
        description: 'Compound chest exercise performed lying on a bench',
        category: 'exercise',
        isPublic: true,
        creator: systemUser._id,
        tags: ['chest', 'compound', 'push', 'barbell'],
        defaultMetadata: {
          sets: 3,
          reps: 10,
          restTime: 90,
          equipment: 'barbell',
        },
      },
      {
        title: 'Squat',
        description: 'Compound leg exercise',
        category: 'exercise',
        isPublic: true,
        creator: systemUser._id,
        tags: ['legs', 'compound', 'barbell', 'quadriceps'],
        defaultMetadata: {
          sets: 3,
          reps: 8,
          restTime: 120,
          equipment: 'barbell',
        },
      },
      {
        title: 'Deadlift',
        description: 'Full body compound exercise',
        category: 'exercise',
        isPublic: true,
        creator: systemUser._id,
        tags: ['back', 'compound', 'barbell', 'full-body'],
        defaultMetadata: {
          sets: 3,
          reps: 5,
          restTime: 180,
          equipment: 'barbell',
        },
      },
      {
        title: 'Pull-ups',
        description: 'Bodyweight back exercise',
        category: 'exercise',
        isPublic: true,
        creator: systemUser._id,
        tags: ['back', 'compound', 'pull', 'bodyweight'],
        defaultMetadata: {
          sets: 3,
          reps: 10,
          restTime: 90,
          equipment: 'pull-up bar',
        },
      },
      {
        title: 'Push-ups',
        description: 'Bodyweight chest exercise',
        category: 'exercise',
        isPublic: true,
        creator: systemUser._id,
        tags: ['chest', 'compound', 'push', 'bodyweight'],
        defaultMetadata: {
          sets: 3,
          reps: 15,
          restTime: 60,
          equipment: 'none',
        },
      },
      {
        title: 'Bicep Curls',
        description: 'Isolation arm exercise',
        category: 'exercise',
        isPublic: true,
        creator: systemUser._id,
        tags: ['arms', 'isolation', 'biceps', 'dumbbell'],
        defaultMetadata: {
          sets: 3,
          reps: 12,
          restTime: 60,
          equipment: 'dumbbell',
        },
      },
      {
        title: 'Tricep Dips',
        description: 'Bodyweight tricep exercise',
        category: 'exercise',
        isPublic: true,
        creator: systemUser._id,
        tags: ['arms', 'compound', 'triceps', 'bodyweight'],
        defaultMetadata: {
          sets: 3,
          reps: 12,
          restTime: 60,
          equipment: 'dip bars',
        },
      },
      {
        title: 'Shoulder Press',
        description: 'Compound shoulder exercise',
        category: 'exercise',
        isPublic: true,
        creator: systemUser._id,
        tags: ['shoulders', 'compound', 'push', 'dumbbell'],
        defaultMetadata: {
          sets: 3,
          reps: 10,
          restTime: 90,
          equipment: 'dumbbell',
        },
      },
      {
        title: 'Plank',
        description: 'Core stability exercise',
        category: 'exercise',
        isPublic: true,
        creator: systemUser._id,
        tags: ['core', 'isometric', 'bodyweight'],
        defaultMetadata: {
          sets: 3,
          duration: 60,
          restTime: 60,
          equipment: 'none',
        },
      },
      {
        title: 'Running',
        description: 'Cardiovascular exercise',
        category: 'exercise',
        isPublic: true,
        creator: systemUser._id,
        tags: ['cardio', 'full-body', 'outdoor'],
        defaultMetadata: {
          duration: 1800, // 30 minutes
          equipment: 'none',
        },
      },

      // Chore templates
      {
        title: 'Vacuum floors',
        description: 'Vacuum all floors in the house',
        category: 'chore',
        isPublic: true,
        creator: systemUser._id,
        tags: ['cleaning', 'floors', 'indoor'],
        defaultMetadata: {
          estimatedDuration: 30,
          frequency: 'weekly',
        },
      },
      {
        title: 'Clean bathroom',
        description: 'Clean and sanitize bathroom',
        category: 'chore',
        isPublic: true,
        creator: systemUser._id,
        tags: ['cleaning', 'bathroom', 'sanitize'],
        defaultMetadata: {
          estimatedDuration: 45,
          frequency: 'weekly',
        },
      },
      {
        title: 'Do laundry',
        description: 'Wash, dry, and fold clothes',
        category: 'chore',
        isPublic: true,
        creator: systemUser._id,
        tags: ['laundry', 'clothes'],
        defaultMetadata: {
          estimatedDuration: 120,
          frequency: 'weekly',
        },
      },
      {
        title: 'Mow lawn',
        description: 'Mow and edge the lawn',
        category: 'chore',
        isPublic: true,
        creator: systemUser._id,
        tags: ['outdoor', 'lawn', 'yard-work'],
        defaultMetadata: {
          estimatedDuration: 60,
          frequency: 'weekly',
        },
      },
      {
        title: 'Wash dishes',
        description: 'Wash and put away dishes',
        category: 'chore',
        isPublic: true,
        creator: systemUser._id,
        tags: ['cleaning', 'kitchen', 'daily'],
        defaultMetadata: {
          estimatedDuration: 15,
          frequency: 'daily',
        },
      },

      // Shopping item templates
      {
        title: 'Milk',
        description: 'Dairy milk',
        category: 'shopping-item',
        isPublic: true,
        creator: systemUser._id,
        tags: ['dairy', 'refrigerated', 'groceries'],
        defaultMetadata: {
          unit: 'gallon',
          defaultQuantity: 1,
        },
      },
      {
        title: 'Bread',
        description: 'Sliced bread',
        category: 'shopping-item',
        isPublic: true,
        creator: systemUser._id,
        tags: ['bakery', 'groceries'],
        defaultMetadata: {
          unit: 'loaf',
          defaultQuantity: 1,
        },
      },
      {
        title: 'Eggs',
        description: 'Fresh eggs',
        category: 'shopping-item',
        isPublic: true,
        creator: systemUser._id,
        tags: ['dairy', 'protein', 'groceries'],
        defaultMetadata: {
          unit: 'dozen',
          defaultQuantity: 1,
        },
      },
      {
        title: 'Bananas',
        description: 'Fresh bananas',
        category: 'shopping-item',
        isPublic: true,
        creator: systemUser._id,
        tags: ['produce', 'fruit', 'groceries'],
        defaultMetadata: {
          unit: 'lb',
          defaultQuantity: 2,
        },
      },
      {
        title: 'Chicken breast',
        description: 'Fresh chicken breast',
        category: 'shopping-item',
        isPublic: true,
        creator: systemUser._id,
        tags: ['meat', 'protein', 'groceries'],
        defaultMetadata: {
          unit: 'lb',
          defaultQuantity: 2,
        },
      },
    ];

    // Clear existing templates
    await ItemTemplate.deleteMany({ creator: systemUser._id });

    // Insert new templates
    await ItemTemplate.insertMany(templates);

    console.log(`Successfully seeded ${templates.length} templates`);
    process.exit(0);
  } catch (error) {
    console.error('Error seeding templates:', error);
    process.exit(1);
  }
};

seedTemplates();
