#!/usr/bin/env node
/**
 * Showcase seed: three demo accounts that exercise every feature, so a reviewer
 * can sign in and see the app in use (docs/deployment/local-setup.md).
 *
 *   alex@example.com    everyday user + coached client (the demo login)
 *   sam@example.com     Alex's partner: shared household and groceries
 *   jordan@example.com  coach: programme, clients, appointment, pending invite
 *
 * Usage:
 *   SHOWCASE_PASSWORD='…' node src/scripts/seedShowcase.js
 *
 * Idempotent: deletes the showcase accounts and everything they own, then
 * re-creates them with dates relative to today. Touches no other accounts.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const config = require('../config');
const { User, List, Task, Group, WorkoutSession, ExerciseLog, TrainerClient } = require('../models');
const DailyPlan = require('../models/DailyPlan');
const WeeklyPlan = require('../models/WeeklyPlan');
const TaskCompletion = require('../models/TaskCompletion');
const Notification = require('../models/Notification');
const Invitation = require('../models/Invitation');
const { createAccount } = require('../utils/accountSetup');
const { PEOPLE, SHOWCASE_EMAILS } = require('./showcase/data');
const { seedCoaching } = require('./showcase/coaching');
const { seedHousehold, seedPersonal, seedTodayPlan, seedNotifications } = require('./showcase/life');

/** Remove the showcase accounts and everything they own or received. */
async function removeShowcase() {
  const users = await User.find({ email: { $in: SHOWCASE_EMAILS } }).select('_id');
  const userIds = users.map((u) => u._id);
  const lists = await List.find({ owner: { $in: userIds } }).select('_id');
  const listIds = lists.map((l) => l._id);
  const sessions = await WorkoutSession.find({ user: { $in: userIds } }).select('_id');

  await Promise.all([
    Task.deleteMany({ $or: [{ owner: { $in: userIds } }, { list: { $in: listIds } }] }),
    List.deleteMany({ _id: { $in: listIds } }),
    Group.deleteMany({ owner: { $in: userIds } }),
    DailyPlan.deleteMany({ user: { $in: userIds } }),
    WeeklyPlan.deleteMany({ user: { $in: userIds } }),
    TaskCompletion.deleteMany({ user: { $in: userIds } }),
    ExerciseLog.deleteMany({ workoutSession: { $in: sessions.map((s) => s._id) } }),
    WorkoutSession.deleteMany({ user: { $in: userIds } }),
    Notification.deleteMany({ recipient: { $in: userIds } }),
    TrainerClient.deleteMany({ $or: [{ trainer: { $in: userIds } }, { email: { $in: SHOWCASE_EMAILS } }] }),
    Invitation.deleteMany({ $or: [{ invitedBy: { $in: userIds } }, { email: { $in: SHOWCASE_EMAILS } }] }),
  ]);
  await User.deleteMany({ _id: { $in: userIds } });
  return userIds.length;
}

async function createPerson({ name, email }, password, extra = {}) {
  const { user } = await createAccount({ name, email, password, role: extra.role }, 'mobile');
  user.set({ onboarding: { pending: false, completedAt: new Date(), useCases: extra.useCases ?? [] }, verified_email: true, ...extra.fields });
  await user.save();
  return user;
}

/** Create the showcase data. Expects an open mongoose connection. */
async function seedShowcase({ password, now = new Date() }) {
  const removed = await removeShowcase();

  const alex = await createPerson(PEOPLE.alex, password, { useCases: ['training', 'household', 'shopping', 'tasks'] });
  const sam = await createPerson(PEOPLE.sam, password, { useCases: ['household', 'shopping'] });
  const jordan = await createPerson(PEOPLE.jordan, password, {
    role: 'coach',
    fields: { subscription: { status: 'trialing' } },
  });
  await Promise.all([
    User.updateOne({ _id: alex._id }, { $addToSet: { contacts: jordan._id } }),
    User.updateOne({ _id: jordan._id }, { $addToSet: { contacts: alex._id } }),
  ]);

  const household = await seedHousehold({ alex, sam });
  const personal = await seedPersonal({ alex, sam, now });
  const { programmeList, nextSession } = await seedCoaching({ coach: jordan, client: alex, now });
  await seedTodayPlan({ alex, now, nextSession, personal, household });
  await seedNotifications({ alex, sam, jordan, programmeList, household });

  return { removed, users: [alex, sam, jordan] };
}

async function main() {
  const password = process.env.SHOWCASE_PASSWORD;
  if (!password || password.length < 8) {
    console.error("Set SHOWCASE_PASSWORD (8+ characters): SHOWCASE_PASSWORD='…' node src/scripts/seedShowcase.js");
    process.exit(1);
  }
  await mongoose.connect(config.mongoUri);
  try {
    const { removed, users } = await seedShowcase({ password });
    if (removed) console.log(`Removed ${removed} previous showcase account(s).`);
    for (const u of users) console.log(`  ${u.email.padEnd(22)} ${u.role === 'coach' ? 'coach (web: /clients)' : 'member'}`);
    console.log('Showcase ready. Sign in with any account above and SHOWCASE_PASSWORD.');
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { seedShowcase, removeShowcase };
