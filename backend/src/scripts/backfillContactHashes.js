#!/usr/bin/env node
/**
 * backfillContactHashes.js
 *
 * Populates `emailHash` / `phoneHash` on existing users so privacy-preserving
 * contact discovery (POST /users/discover) can match them. New/edited users get
 * these fields automatically via the User pre-save hook; this covers accounts
 * created before the feature landed.
 *
 * Usage:
 *   node src/scripts/backfillContactHashes.js
 *
 * Safe to re-run — recomputes from the current email/phone every time.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const { hashEmail, hashPhone } = require('../utils/contactHash');

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ Connected to MongoDB\n');

  const users = await User.find({}, 'email phone').lean();
  console.log(`Found ${users.length} users\n`);

  let updated = 0;
  for (const user of users) {
    const emailHash = hashEmail(user.email);
    const phoneHash = hashPhone(user.phone);
    await User.updateOne(
      { _id: user._id },
      phoneHash
        ? { $set: { emailHash, phoneHash } }
        : { $set: { emailHash }, $unset: { phoneHash: '' } }
    );
    updated += 1;
  }

  console.log(`\nDone. Backfilled ${updated} users.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
