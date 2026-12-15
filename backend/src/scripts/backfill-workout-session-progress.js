#!/usr/bin/env node
/**
 * backfill-workout-session-progress.js
 *
 * Recomputes `completedExercises`, `skippedExercises` and `totalExercises` on
 * every WorkoutSession. Older code counted only the log-level `completed` flag
 * (which the mobile player never sets), so history showed "0/n exercises", and
 * replaced `totalExercises` with the number of logs. Also closes in-progress
 * sessions older than the resume window as abandoned.
 *
 * Usage:
 *   node src/scripts/backfill-workout-session-progress.js [--dry-run]
 *
 * Safe to re-run.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const WorkoutSession = require('../models/WorkoutSession');
const ExerciseLog = require('../models/ExerciseLog');
const Task = require('../models/Task');
const { progressFromLogs, resumeCutoff } = require('../utils/workoutSessionProgress');

async function run({ dryRun }) {
  await mongoose.connect(process.env.MONGODB_URI);
  const cutoff = resumeCutoff();
  const plannedCounts = new Map();
  let changed = 0;
  let abandoned = 0;

  for await (const session of WorkoutSession.find().cursor()) {
    const dayId = String(session.workoutDay);
    if (!plannedCounts.has(dayId)) plannedCounts.set(dayId, await Task.countDocuments({ parent: session.workoutDay }));
    const logs = await ExerciseLog.find({ workoutSession: session._id }).lean();
    const next = progressFromLogs(logs, plannedCounts.get(dayId));

    const stale = session.status === 'in_progress' && session.startTime < cutoff;
    const differs = Object.keys(next).some((k) => session[k] !== next[k]);
    if (!differs && !stale) continue;

    Object.assign(session, next);
    if (stale) {
      session.status = 'abandoned';
      session.endTime = session.endTime || cutoff;
      abandoned += 1;
    }
    changed += 1;
    if (!dryRun) await session.save();
  }

  console.log(`${dryRun ? '[dry run] ' : ''}Updated ${changed} sessions (${abandoned} closed as abandoned).`);
  await mongoose.disconnect();
}

run({ dryRun: process.argv.includes('--dry-run') }).catch((err) => {
  console.error(err);
  process.exit(1);
});
