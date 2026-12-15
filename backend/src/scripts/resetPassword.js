// Usage: NEW_PASSWORD='…' node src/scripts/resetPassword.js you@example.com
const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');

const resetPassword = async () => {
  const email = process.argv[2];
  const newPassword = process.env.NEW_PASSWORD;
  if (!email || !newPassword) {
    console.error("Usage: NEW_PASSWORD='…' node src/scripts/resetPassword.js <email>");
    process.exit(1);
  }
  if (newPassword.length < 8) {
    console.error('NEW_PASSWORD must be at least 8 characters');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      console.error('User not found:', email);
      process.exit(1);
    }

    user.password = newPassword; // hashed by the User pre-save hook
    user.refreshTokens = [];
    await user.save();

    console.log('Password reset (and sessions signed out) for:', email);
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

resetPassword();
