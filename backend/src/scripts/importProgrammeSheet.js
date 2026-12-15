#!/usr/bin/env node
/**
 * Import a trainer coaching spreadsheet (.xlsx) as a workout programme.
 * Same parser/importer as POST /api/programmes/import.
 *
 * Usage:
 *   node src/scripts/importProgrammeSheet.js "<file.xlsx>" <ownerEmail> [--dry-run] [--name "Programme name"]
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const config = require('../config');
const User = require('../models/User');
const { workbookToSheets } = require('../utils/programmeSheet/workbookToSheets');
const { parseProgrammeSheets } = require('../utils/programmeSheet/parseProgrammeSheets');
const { importProgramme } = require('../utils/programmeSheet/importProgramme');
const { defaultProgrammeName } = require('../utils/programmeSheet/programmeName');

function parseArgs(argv) {
  const args = { dryRun: false, name: null, positional: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--dry-run') args.dryRun = true;
    else if (argv[i] === '--name') args.name = argv[++i];
    else args.positional.push(argv[i]);
  }
  return args;
}

async function main() {
  const { dryRun, name, positional } = parseArgs(process.argv.slice(2));
  const [file, email] = positional;
  if (!file || !email) {
    console.error('Usage: node src/scripts/importProgrammeSheet.js "<file.xlsx>" <ownerEmail> [--dry-run] [--name "…"]');
    process.exit(1);
  }

  const parsed = parseProgrammeSheets(await workbookToSheets(fs.readFileSync(file)));
  const programmeName = name || defaultProgrammeName(path.basename(file));

  console.log(`📄 ${programmeName}: ${parsed.sessions.length} sessions (skipped: ${parsed.skippedSheets.join(', ') || 'none'})`);
  for (const s of parsed.sessions) console.log(`   • ${s.title} — ${s.exercises.length} exercises`);
  if (dryRun) return;

  await mongoose.connect(config.mongoUri);
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) throw new Error(`User not found: ${email}`);

  const result = await importProgramme(parsed, { ownerId: user._id, name: programmeName });
  if (result.existing) {
    console.log(`⚠️  "${programmeName}" already exists for ${email} — skipped`);
  } else {
    console.log(`✅ Created "${programmeName}" (${result.sessions} sessions, ${result.exercises} exercises)`);
    console.log(`🏦 New bank exercises (${result.createdExercises.length}): ${result.createdExercises.join(', ') || 'none'}`);
  }
  await mongoose.connection.close();
}

main().catch(async (err) => {
  console.error('❌', err.message);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
});
