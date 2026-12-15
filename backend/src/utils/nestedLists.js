const List = require('../models/List');

/** Ids of the lists created inside `parentId` (an event's shopping list, guest list…). */
const nestedListIds = async (parentId) => {
  const lists = await List.find({ parentList: parentId }).select('_id');
  return lists.map((l) => l._id);
};

module.exports = { nestedListIds };
