#!/usr/bin/env node
/**
 * Demo/dev seed: create (or reuse) a coach account and link an existing user as
 * their client. Optionally hands one of the client's workout programmes to the
 * coach so it shows on the client page (progress only covers coach-owned copies).
 *
 * Usage:
 *   COACH_PASSWORD=... node src/scripts/seedCoachClient.js <coachEmail> "<Coach Name>" <clientEmail> [--programme "<name>"]
 *
 * --programme: the client's programme becomes the coach's client copy (owner →
 * coach, client stays member + accepted assignee, completion history untouched),
 * and the coach also gets an unassigned template copy for the Programmes page.
 */

require('dotenv').config();
const crypto = require('crypto');
const mongoose = require('mongoose');
const config = require('../config');
const User = require('../models/User');
const List = require('../models/List');
const Task = require('../models/Task');
const TrainerClient = require('../models/TrainerClient');

function parseArgs(argv) {
  const args = { programme: null, positional: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--programme') args.programme = argv[++i];
    else args.positional.push(argv[i]);
  }
  return args;
}

async function findOrCreateCoach(email, name) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    if (existing.role !== 'coach') {
      existing.role = 'coach';
      await existing.save();
    }
    return { coach: existing, password: null };
  }
  const password = process.env.COACH_PASSWORD || crypto.randomBytes(9).toString('base64url');
  const coach = await User.create({ name, email, password, role: 'coach', verified_email: true });
  return { coach, password };
}

async function findOrCreateRelationship(coach, client) {
  const existing = await TrainerClient.findOne({ trainer: coach._id, email: client.email });
  if (existing) return existing;
  return TrainerClient.create({
    trainer: coach._id,
    clientUser: client._id,
    name: client.name,
    email: client.email,
    status: 'active',
  });
}

async function copyAsTemplate(list, coachId) {
  const source = list.toObject();
  const template = await List.create({
    name: source.name,
    type: 'workout',
    color: source.color,
    owner: coachId,
    members: [coachId],
    admins: [coachId],
    settings: source.settings,
  });
  const tasks = await Task.find({ list: list._id, archivedAt: null, isTemplate: { $ne: true } }).lean();
  const fields = ({ title, description, type, sortOrder, metadata }) => ({ title, description, type, sortOrder, metadata });
  for (const session of tasks.filter((t) => !t.parent)) {
    const base = { owner: coachId, list: template._id, state: 'todo' };
    const day = await Task.create({ ...fields(session), ...base });
    const children = tasks
      .filter((t) => t.parent && String(t.parent) === String(session._id))
      .map((ex) => ({ ...fields(ex), ...base, parent: day._id }));
    if (children.length) await Task.insertMany(children);
  }
  return template;
}

async function handOverProgramme(name, coach, client, relationship) {
  const list = await List.findOne({ name, owner: client._id, type: 'workout', archivedAt: null });
  if (!list) {
    const already = await List.findOne({ name, owner: coach._id, 'assignment.client': client._id });
    console.log(already ? `"${name}" already handed over.` : `No programme "${name}" owned by the client.`);
    return;
  }
  const template = await copyAsTemplate(list, coach._id);

  list.owner = coach._id;
  list.members = [...new Set([String(coach._id), String(client._id), ...list.members.map(String)])];
  list.admins = [coach._id];
  list.assignment = {
    sourceList: template._id,
    trainerClient: relationship._id,
    client: client._id,
    assignedAt: new Date(),
  };
  await list.save();

  const tasks = await Task.find({ list: list._id, isTemplate: { $ne: true } });
  for (const task of tasks) {
    task.owner = coach._id;
    if (!task.assignees.some((a) => String(a) === String(client._id))) task.assignees.push(client._id);
    task.assigneeStatus.set(String(client._id), 'accepted');
    await task.save();
  }
  console.log(`Handed "${name}" to the coach (${tasks.length} tasks); template copy ${template._id}.`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const [coachEmail, coachName, clientEmail] = args.positional;
  if (!coachEmail || !coachName || !clientEmail) {
    console.error('Usage: node src/scripts/seedCoachClient.js <coachEmail> "<Coach Name>" <clientEmail> [--programme "<name>"]');
    process.exit(1);
  }

  await mongoose.connect(config.mongoUri);
  try {
    const client = await User.findOne({ email: clientEmail.toLowerCase() });
    if (!client) throw new Error(`No user with email ${clientEmail}`);

    const { coach, password } = await findOrCreateCoach(coachEmail, coachName);
    console.log(password ? `Created coach ${coach.email} (password: ${password})` : `Using existing coach ${coach.email}`);

    const relationship = await findOrCreateRelationship(coach, client);
    console.log(`Client relationship ${relationship._id}: ${client.name}`);

    if (args.programme) await handOverProgramme(args.programme, coach, client, relationship);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
