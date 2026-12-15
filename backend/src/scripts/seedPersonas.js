#!/usr/bin/env node
/**
 * Persona seed: a cast of ~25 overlapping accounts that exercise the web
 * dashboard's big-screen views (docs/development/personas.md).
 *
 *   1. Trainer with 15 clients        dana@example.com
 *   2. Five housemates                leo@example.com (and ana, tom, nadia, owen)
 *   3. Family with two children       claire@example.com, mark@example.com
 *   4. Older family                   margaret@example.com, peter@example.com
 *   5. Friend groups                  kate@example.com, sofia@example.com, tom@example.com
 *   + Circle: days, weeks and lists shared, celebrations, cheers, notes and nudges (personas/circleData.js)
 *
 * Usage:
 *   PERSONA_PASSWORD='…' node src/scripts/seedPersonas.js
 *
 * Idempotent: removes the persona accounts and everything they own, then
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
const Note = require('../models/Note');
const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const CircleShare = require('../models/CircleShare');
const CircleFollow = require('../models/CircleFollow');
const Encouragement = require('../models/Encouragement');
const CircleMoment = require('../models/CircleMoment');
const { PEOPLE, PERSONA_EMAILS } = require('./personas/cast');
const { createPerson, newList, tasksOn, accepted, epoch, dayAt } = require('./personas/helpers');
const { seedTrainer } = require('./personas/trainer');
const { seedHousemates } = require('./personas/housemates');
const { seedFamily } = require('./personas/family');
const { seedExtendedFamily } = require('./personas/extendedFamily');
const { seedFriends } = require('./personas/friends');
const { seedCircle } = require('./personas/circle');

async function removePersonas() {
  const users = await User.find({ email: { $in: PERSONA_EMAILS } }).select('_id');
  const userIds = users.map((u) => u._id);
  const lists = await List.find({ owner: { $in: userIds } }).select('_id');
  const listIds = lists.map((l) => l._id);
  const sessions = await WorkoutSession.find({ user: { $in: userIds } }).select('_id');
  const groups = await Group.find({ owner: { $in: userIds } }).select('_id');
  const groupIds = groups.map((g) => g._id);

  await Promise.all([
    Task.deleteMany({ $or: [{ owner: { $in: userIds } }, { list: { $in: listIds } }] }),
    List.deleteMany({ _id: { $in: listIds } }),
    Note.deleteMany({ $or: [{ author: { $in: userIds } }, { list: { $in: listIds } }] }),
    Group.deleteMany({ _id: { $in: groupIds } }),
    Expense.deleteMany({ group: { $in: groupIds } }),
    Settlement.deleteMany({ group: { $in: groupIds } }),
    DailyPlan.deleteMany({ user: { $in: userIds } }),
    WeeklyPlan.deleteMany({ user: { $in: userIds } }),
    TaskCompletion.deleteMany({ user: { $in: userIds } }),
    ExerciseLog.deleteMany({ workoutSession: { $in: sessions.map((s) => s._id) } }),
    WorkoutSession.deleteMany({ user: { $in: userIds } }),
    Notification.deleteMany({ recipient: { $in: userIds } }),
    TrainerClient.deleteMany({ $or: [{ trainer: { $in: userIds } }, { email: { $in: PERSONA_EMAILS } }] }),
    Invitation.deleteMany({ $or: [{ invitedBy: { $in: userIds } }, { email: { $in: PERSONA_EMAILS } }] }),
    CircleShare.deleteMany({ owner: { $in: userIds } }),
    CircleFollow.deleteMany({ $or: [{ owner: { $in: userIds } }, { follower: { $in: userIds } }] }),
    Encouragement.deleteMany({ $or: [{ from: { $in: userIds } }, { to: { $in: userIds } }] }),
    CircleMoment.deleteMany({ owner: { $in: userIds } }),
  ]);
  await User.deleteMany({ _id: { $in: userIds } });
  return userIds.length;
}

/** A few personal to-dos so each main login has something of their own. */
async function seedPersonalTodos(people, now) {
  const todos = {
    dana: ['Send December invoices', 'Renew first-aid certificate', 'Post the January class timetable'],
    claire: ['Book parents’ evening slot', 'Return library books', 'Reply to the swim club email'],
    leo: ['Fix the bike puncture', 'Call the bank about the card'],
    kate: ['Expense the Berlin trip', 'Buy ski socks'],
    margaret: ['Christmas cards to the neighbours', 'Ring the GP surgery'],
  };
  for (const [key, titles] of Object.entries(todos)) {
    const user = people[key];
    const list = await List.findById(user.defaultTodoList);
    await tasksOn(list, user, titles.map((title, i) => ({ title, ...(i === 0 ? { deadline: epoch(dayAt(now, 2, 17)), priority: 2 } : {}) })));
  }
  const studio = await newList(people.dana, [], { name: 'Studio admin', type: 'project', color: 5, deadline: dayAt(now, 40, 12) });
  await tasksOn(studio, people.dana, [
    { title: 'Price up a second squat rack', state: 'in_progress', ...accepted(people.dana) },
    { title: 'New-year challenge: plan and poster', ...accepted(people.dana) },
    { title: 'Switch card payments provider', ...accepted(people.dana) },
  ]);
}

/** Create the persona data. Expects an open mongoose connection. */
async function seedPersonas({ password, now = new Date() }) {
  const removed = await removePersonas();
  const people = {};
  for (const p of Object.values(PEOPLE)) people[p.key] = await createPerson(p, password);

  await seedTrainer({ people, now });
  await seedHousemates({ people, now });
  await seedFamily({ people, now });
  await seedExtendedFamily({ people, now });
  await seedFriends({ people, now });
  await seedPersonalTodos(people, now);
  await seedCircle({ people, now });

  return { removed, users: Object.values(people) };
}

async function main() {
  const password = process.env.PERSONA_PASSWORD;
  if (!password || password.length < 8) {
    console.error("Set PERSONA_PASSWORD (8+ characters): PERSONA_PASSWORD='…' node src/scripts/seedPersonas.js");
    process.exit(1);
  }
  await mongoose.connect(config.mongoUri);
  try {
    const { removed, users } = await seedPersonas({ password });
    if (removed) console.log(`Removed ${removed} previous persona account(s).`);
    for (const u of users) console.log(`  ${u.email.padEnd(24)} ${u.name}${u.role === 'coach' ? ' (coach)' : ''}`);
    console.log('Personas ready. Sign in with any account above and PERSONA_PASSWORD.');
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

module.exports = { seedPersonas, removePersonas };
