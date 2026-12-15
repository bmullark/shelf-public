const Task = require('../models/Task');

// Item templates and exercise templates for task forms.

// Get item templates for a specific item type name
const getItemTemplates = async (req, res, next) => {
  try {
    const { itemTypeName } = req.params;
    const Type = require('../models/Type');

    // Find the item type
    const itemType = await Type.findOne({ name: itemTypeName });
    if (!itemType) {
      return res.json({ items: [] });
    }

    // Get all template tasks of this type
    const items = await Task.find({
      type: itemType._id,
      isTemplate: true,
    })
      .populate('type', 'name format')
      .sort({ title: 1 });

    res.json({ items });
  } catch (error) {
    next(error);
  }
};

// Legacy: Get exercise templates (backward compatibility)
const getExercises = async (req, res, next) => {
  req.params.itemTypeName = 'exercise';
  return getItemTemplates(req, res, next);
};

// Create a new exercise template
const createExercise = async (req, res, next) => {
  try {
    const { title, description, muscleGroups, muscleGroup, equipment, videoUrl } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }

    const Type = require('../models/Type');
    let exerciseType = await Type.findOne({ name: 'exercise' });
    if (!exerciseType) {
      exerciseType = await Type.create({ name: 'exercise', format: 'checkbox' });
    }

    // Structured exercise classification lives on metadata.workout so the picker
    // can filter the bank by muscle group / equipment. An exercise can target
    // several muscle groups, so `muscleGroups` is stored as a de-duplicated array
    // (the legacy singular `muscleGroup` is still accepted and folded in).
    const workoutMeta = {};
    const rawGroups = [
      ...(Array.isArray(muscleGroups) ? muscleGroups : []),
      ...(typeof muscleGroup === 'string' ? [muscleGroup] : []),
    ];
    const cleanedGroups = Array.from(
      new Set(
        rawGroups
          .map((g) => String(g).trim().toLowerCase())
          .filter(Boolean)
      )
    );
    if (cleanedGroups.length > 0) {
      workoutMeta.muscleGroups = cleanedGroups;
    }
    if (typeof equipment === 'string' && equipment.trim()) {
      workoutMeta.equipment = equipment.trim().toLowerCase();
    }
    if (typeof videoUrl === 'string' && /^https?:\/\//i.test(videoUrl.trim())) {
      workoutMeta.videoUrl = videoUrl.trim();
    }

    const exercise = await Task.create({
      title: title.trim(),
      description: description?.trim(),
      type: exerciseType._id,
      owner: req.user._id,
      isTemplate: true,
      state: 'todo',
      ...(Object.keys(workoutMeta).length > 0 ? { metadata: { workout: workoutMeta } } : {}),
    });

    await exercise.populate('type', 'name format');
    res.status(201).json({ item: exercise });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getItemTemplates,
  getExercises,
  createExercise,
};
