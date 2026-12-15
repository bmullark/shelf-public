const ItemTemplate = require('../models/ItemTemplate');

// Search item templates
const searchTemplates = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { query, category, limit = 20 } = req.query;

    const searchFilter = {
      $or: [
        { isPublic: true },
        { creator: userId },
      ],
    };

    if (category && category !== 'all') {
      searchFilter.category = category;
    }

    if (query && query.trim().length > 0) {
      searchFilter.$text = { $search: query };
    }

    const templates = await ItemTemplate.find(searchFilter)
      .populate('creator', 'name')
      .sort(query ? { score: { $meta: 'textScore' }, usageCount: -1 } : { usageCount: -1 })
      .limit(parseInt(limit));

    res.json({ templates });
  } catch (error) {
    next(error);
  }
};

// Get single template
const getTemplate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const template = await ItemTemplate.findById(id).populate('creator', 'name');

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    if (!template.canAccess(userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ template });
  } catch (error) {
    next(error);
  }
};

// Create template
const createTemplate = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { title, description, category, isPublic, tags, defaultMetadata } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const template = new ItemTemplate({
      title: title.trim(),
      description: description?.trim(),
      category: category || 'general',
      isPublic: isPublic || false,
      creator: userId,
      tags: tags || [],
      defaultMetadata: defaultMetadata || {},
    });

    await template.save();

    res.status(201).json({ template });
  } catch (error) {
    next(error);
  }
};

// Update template
const updateTemplate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const updates = req.body;

    const template = await ItemTemplate.findById(id);

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    // Only creator can update
    if (template.creator.toString() !== userId.toString()) {
      return res.status(403).json({ error: 'Only the creator can update this template' });
    }

    // Update allowed fields
    const allowedUpdates = ['title', 'description', 'category', 'isPublic', 'tags', 'defaultMetadata'];
    allowedUpdates.forEach((field) => {
      if (updates[field] !== undefined) {
        template[field] = updates[field];
      }
    });

    await template.save();

    res.json({ template });
  } catch (error) {
    next(error);
  }
};

// Delete template
const deleteTemplate = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const template = await ItemTemplate.findById(id);

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    // Only creator can delete
    if (template.creator.toString() !== userId.toString()) {
      return res.status(403).json({ error: 'Only the creator can delete this template' });
    }

    await template.deleteOne();

    res.json({ message: 'Template deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Get popular templates
const getPopularTemplates = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { category, limit = 10 } = req.query;

    const filter = {
      $or: [
        { isPublic: true },
        { creator: userId },
      ],
    };

    if (category && category !== 'all') {
      filter.category = category;
    }

    const templates = await ItemTemplate.find(filter)
      .populate('creator', 'name')
      .sort({ usageCount: -1 })
      .limit(parseInt(limit));

    res.json({ templates });
  } catch (error) {
    next(error);
  }
};

// Get templates by category
const getTemplatesByCategory = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const categories = ['exercise', 'chore', 'shopping-item', 'project-task', 'general'];
    const templatesByCategory = {};

    for (const category of categories) {
      const templates = await ItemTemplate.find({
        category,
        $or: [
          { isPublic: true },
          { creator: userId },
        ],
      })
        .populate('creator', 'name')
        .sort({ usageCount: -1 })
        .limit(5);

      templatesByCategory[category] = templates;
    }

    res.json({ categories: templatesByCategory });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  searchTemplates,
  getTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  getPopularTemplates,
  getTemplatesByCategory,
};
