const { NUM_OF_COLORS } = require('./constants');

// Get a random color index (1 to NUM_OF_COLORS)
const getRandomListColor = () => {
  return Math.floor(Math.random() * NUM_OF_COLORS) + 1;
};

module.exports = {
  getRandomListColor,
};
