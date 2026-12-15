#!/usr/bin/env node
/**
 * triageToken.js
 *
 * Creates, lists and revokes `tickets:triage` integration tokens: what the n8n
 * ticket workflow and integrations/triage/tickets.js use to read and assess bug
 * reports (docs/features/bug-reports.md). Only an app admin (User.isAdmin) can
 * own one, and the token stops working if they stop being an admin.
 *
 * Usage (from backend/, on a machine with MONGODB_URI):
 *   node src/scripts/triageToken.js create --email you@example.com --name "n8n triage"
 *   node src/scripts/triageToken.js list
 *   node src/scripts/triageToken.js revoke --prefix ikt_AbC123
 *
 * `create` prints the token once. Store it somewhere safe; only its hash is kept.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const IntegrationToken = require('../models/IntegrationToken');
const { generateToken } = require('../utils/integrationTokens');

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};

async function create() {
  const email = arg('email');
  const name = arg('name') || 'Ticket triage';
  const user = await User.findOne({ email: email?.toLowerCase() }).select('isAdmin');
  if (!user) throw new Error(`No user with email ${email}`);
  if (!user.isAdmin) throw new Error('Only an admin can own a triage token');
  const { token, tokenHash, prefix } = generateToken();
  await IntegrationToken.create({ name, owner: user._id, list: null, scopes: ['tickets:triage'], tokenHash, prefix });
  console.log(`Created "${name}". Copy this token now; it won't be shown again:\n\n${token}\n`);
}

async function list() {
  const tokens = await IntegrationToken.find({ scopes: 'tickets:triage', revokedAt: null }).sort({ createdAt: -1 });
  if (tokens.length === 0) console.log('No active triage tokens.');
  for (const t of tokens) console.log(`${t.prefix}…  ${t.name}  created ${t.createdAt.toISOString()}  last used ${t.lastUsedAt?.toISOString() ?? 'never'}`);
}

async function revoke() {
  const prefix = arg('prefix');
  if (!prefix) throw new Error('--prefix is required');
  const result = await IntegrationToken.updateMany({ prefix, scopes: 'tickets:triage', revokedAt: null }, { $set: { revokedAt: new Date() } });
  console.log(`Revoked ${result.modifiedCount} token(s).`);
}

async function main() {
  const command = process.argv[2];
  const run = { create, list, revoke }[command];
  if (!run) {
    console.log('Usage: triageToken.js create --email <admin email> [--name <name>] | list | revoke --prefix <ikt_…>');
    process.exit(1);
  }
  await mongoose.connect(process.env.MONGODB_URI);
  try {
    await run();
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
