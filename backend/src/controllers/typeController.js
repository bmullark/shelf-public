const Type = require('../models/Type');

// The built-in Focus type (drives the Pomodoro timer on mobile). Ensured once per
// process so clients never need a create-type call to offer it.
let focusTypeEnsured = false;
const ensureFocusType = async () => {
  if (focusTypeEnsured) return;
  const existing = await Type.findOne({ $or: [{ itemType: 'focus' }, { name: 'Focus' }] });
  if (!existing) {
    await Type.create({ name: 'Focus', format: 'checkbox', itemType: 'focus' });
  } else if (existing.itemType !== 'focus') {
    existing.itemType = 'focus';
    await existing.save();
  }
  focusTypeEnsured = true;
};

// Get all types
const getTypes = async (req, res, next) => {
  try {
    await ensureFocusType();
    const types = await Type.find().sort({ name: 1 });
    res.json({ types });
  } catch (error) {
    next(error);
  }
};

// Get single type
const getType = async (req, res, next) => {
  try {
    const type = await Type.findById(req.params.id);
    if (!type) {
      return res.status(404).json({ error: 'Type not found' });
    }
    res.json({ type });
  } catch (error) {
    next(error);
  }
};

// Create type (could be admin-only in production)
const createType = async (req, res, next) => {
  try {
    const { name, format } = req.body;

    const type = new Type({ name, format });
    await type.save();

    res.status(201).json({ type });
  } catch (error) {
    next(error);
  }
};

// Update type
const updateType = async (req, res, next) => {
  try {
    const { name, format } = req.body;
    const type = await Type.findByIdAndUpdate(
      req.params.id,
      { name, format },
      { new: true, runValidators: true }
    );

    if (!type) {
      return res.status(404).json({ error: 'Type not found' });
    }

    res.json({ type });
  } catch (error) {
    next(error);
  }
};

// Delete type
const deleteType = async (req, res, next) => {
  try {
    const type = await Type.findByIdAndDelete(req.params.id);

    if (!type) {
      return res.status(404).json({ error: 'Type not found' });
    }

    res.json({ message: 'Type deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTypes,
  getType,
  createType,
  updateType,
  deleteType,
};
