/**
 * Static list templates configuration
 * These define pre-built list structures users can create from
 */

const listTemplates = {
  'household-chores': {
    type: 'household-chores',
    name: 'Household Chores',
    description: 'Manage household cleaning tasks with your housemates',
    listType: 'household', // The List model type to create
    supportsSharing: true,

    // Room/space configuration
    rooms: [
      { key: 'bedroom', name: 'Bedroom', defaultCount: 2 },
      { key: 'bathroom', name: 'Bathroom', defaultCount: 2 },
      { key: 'toilet', name: 'Toilet', defaultCount: 2 },
      { key: 'kitchen', name: 'Kitchen', defaultCount: 1 },
      { key: 'living_room', name: 'Living Room', defaultCount: 1 },
      { key: 'dining_room', name: 'Dining Room', defaultCount: 1 },
    ],

    // Suggested tasks with defaults
    // effort is in minutes, recurrence matches the Task model enum
    suggestedTasks: [
      // Kitchen tasks
      {
        key: 'clean_kitchen',
        title: 'Clean kitchen',
        room: 'kitchen',
        effort: 15,
        recurrence: 'daily',
        description: 'Wipe down surfaces, clean stovetop, wash dishes',
      },
      {
        key: 'deep_clean_kitchen',
        title: 'Deep clean kitchen',
        room: 'kitchen',
        effort: 120,
        recurrence: 'bi-annually',
        description: 'Clean inside oven, defrost freezer, clean behind appliances',
      },
      {
        key: 'take_out_bins',
        title: 'Take out bins',
        room: 'kitchen',
        effort: 2,
        recurrence: 'every-other-day',
        description: 'Empty all bins and take to collection point',
      },
      {
        key: 'clean_fridge',
        title: 'Clean fridge',
        room: 'kitchen',
        effort: 30,
        recurrence: 'monthly',
        description: 'Remove expired items, wipe shelves and drawers',
      },
      {
        key: 'mop_kitchen_floor',
        title: 'Mop kitchen floor',
        room: 'kitchen',
        effort: 15,
        recurrence: 'weekly',
        description: 'Sweep and mop the kitchen floor',
      },

      // Living room tasks
      {
        key: 'vacuum_living_room',
        title: 'Vacuum living room',
        room: 'living_room',
        effort: 10,
        recurrence: 'weekly',
        description: 'Vacuum floors and under furniture',
      },
      {
        key: 'dust_living_room',
        title: 'Dust surfaces',
        room: 'living_room',
        effort: 15,
        recurrence: 'weekly',
        description: 'Dust shelves, TV, and furniture surfaces',
      },
      {
        key: 'clean_windows_living',
        title: 'Clean windows',
        room: 'living_room',
        effort: 20,
        recurrence: 'monthly',
        description: 'Clean interior window surfaces',
      },

      // Bathroom tasks
      {
        key: 'clean_bathroom',
        title: 'Clean bathroom',
        room: 'bathroom',
        effort: 20,
        recurrence: 'weekly',
        description: 'Clean sink, shower/bath, mirrors, and floor',
      },
      {
        key: 'deep_clean_bathroom',
        title: 'Deep clean bathroom',
        room: 'bathroom',
        effort: 45,
        recurrence: 'monthly',
        description: 'Scrub grout, descale fixtures, clean exhaust fan',
      },
      {
        key: 'change_towels',
        title: 'Change towels',
        room: 'bathroom',
        effort: 5,
        recurrence: 'weekly',
        description: 'Replace bathroom towels with fresh ones',
      },

      // Toilet tasks
      {
        key: 'clean_toilet',
        title: 'Clean toilet',
        room: 'toilet',
        effort: 10,
        recurrence: 'weekly',
        description: 'Clean toilet bowl, seat, and surrounding area',
      },
      {
        key: 'restock_toilet_supplies',
        title: 'Restock supplies',
        room: 'toilet',
        effort: 2,
        recurrence: 'weekly',
        description: 'Check and restock toilet paper and hand soap',
      },

      // Bedroom tasks
      {
        key: 'change_bed_sheets',
        title: 'Change bed sheets',
        room: 'bedroom',
        effort: 15,
        recurrence: 'weekly',
        description: 'Strip and replace bed linens',
      },
      {
        key: 'vacuum_bedroom',
        title: 'Vacuum bedroom',
        room: 'bedroom',
        effort: 10,
        recurrence: 'weekly',
        description: 'Vacuum floors and under bed',
      },
      {
        key: 'dust_bedroom',
        title: 'Dust bedroom',
        room: 'bedroom',
        effort: 10,
        recurrence: 'bi-weekly',
        description: 'Dust surfaces, nightstands, and shelves',
      },

      // Dining room tasks
      {
        key: 'clean_dining_table',
        title: 'Clean dining table',
        room: 'dining_room',
        effort: 5,
        recurrence: 'daily',
        description: 'Wipe down dining table after meals',
      },
      {
        key: 'vacuum_dining_room',
        title: 'Vacuum dining room',
        room: 'dining_room',
        effort: 10,
        recurrence: 'weekly',
        description: 'Vacuum floor and under table/chairs',
      },

      // General/shared tasks (no specific room)
      {
        key: 'do_laundry',
        title: 'Do laundry',
        room: null,
        effort: 10,
        recurrence: 'weekly',
        description: 'Wash, dry, and fold clothes',
      },
      {
        key: 'water_plants',
        title: 'Water plants',
        room: null,
        effort: 5,
        recurrence: 'weekly',
        description: 'Water all household plants',
      },
      {
        key: 'check_smoke_alarms',
        title: 'Check smoke alarms',
        room: null,
        effort: 5,
        recurrence: 'monthly',
        description: 'Test smoke and CO detectors',
      },
    ],
  },

  // Placeholder for future templates
  // 'workout-routine': { ... },
  // 'meal-planning': { ... },
  // 'pet-care': { ... },
};

// Get all available templates (summary info only)
const getTemplatesList = () => {
  return Object.values(listTemplates).map(template => ({
    type: template.type,
    name: template.name,
    description: template.description,
    icon: template.icon,
    supportsSharing: template.supportsSharing,
  }));
};

// Get full template by type
const getTemplate = (type) => {
  return listTemplates[type] || null;
};

module.exports = {
  listTemplates,
  getTemplatesList,
  getTemplate,
};
