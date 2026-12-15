#!/usr/bin/env node
/**
 * Grant or revoke back-office admin rights. This is the ONLY way to set
 * User.isAdmin: there is deliberately no API for it, so admin access needs
 * shell access to the server.
 *
 * Usage:
 *   node src/scripts/setAdmin.js <email>            # grant
 *   node src/scripts/setAdmin.js <email> --revoke   # revoke
 */

require('dotenv').config();
const mongoose = require('mongoose');
const config = require('../config');
const User = require('../models/User');

async function main() {
  const [email, flag] = process.argv.slice(2);
  if (!email) {
    console.error('Usage: node src/scripts/setAdmin.js <email> [--revoke]');
    process.exit(1);
  }
  await mongoose.connect(config.mongoUri);
  const user = await User.findOneAndUpdate(
    { email: email.toLowerCase().trim() },
    { isAdmin: flag !== '--revoke' },
    { new: true }
  );
  if (!user) {
    console.error(`No user with email ${email}`);
    process.exitCode = 1;
  } else {
    console.log(`${user.email}: isAdmin = ${user.isAdmin}`);
  }
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
