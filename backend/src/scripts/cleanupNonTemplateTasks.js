/**
 * Cleanup script: delete every Task that isn't part of a "household-chores"
 * template or a workout list, plus all dependent records (TaskCompletion,
 * plan items, notes). Lists that end up with zero remaining tasks are
 * also removed.
 *
 * Pre-launch reset. Run with:
 *   node src/scripts/cleanupNonTemplateTasks.js          # dry run
 *   node src/scripts/cleanupNonTemplateTasks.js --apply  # actually delete
 */

const mongoose = require('mongoose');
const config = require('../config');
const Task = require('../models/Task');
const TaskCompletion = require('../models/TaskCompletion');
const DailyPlan = require('../models/DailyPlan');
const WeeklyPlan = require('../models/WeeklyPlan');
const Note = require('../models/Note');
const List = require('../models/List');

const APPLY = process.argv.includes('--apply');

const run = async () => {
  await mongoose.connect(config.mongoUri);
  console.log(`\n${APPLY ? '⚠️  APPLY MODE — deletions will be committed' : 'Dry run — no changes will be written'}\n`);

  // 1. Lists we keep: any list of type 'workout'
  const workoutLists = await List.find({ type: 'workout' }).select('_id name type');
  const workoutListIds = new Set(workoutLists.map((l) => l._id.toString()));
  console.log(`Workout lists kept: ${workoutLists.length}`);

  // 2. Tasks we keep:
  //    - any non-template task in a workout list
  //    - any non-template task with listTemplateType === 'household-chores'
  const keptTasks = await Task.find({
    isTemplate: { $ne: true },
    $or: [
      { list: { $in: Array.from(workoutListIds) } },
      { listTemplateType: 'household-chores' },
    ],
  }).select('_id list');
  const keptTaskIds = new Set(keptTasks.map((t) => t._id.toString()));
  console.log(`Tasks kept: ${keptTasks.length}`);

  // 3. Anything else (non-template) is going.
  const tasksToDelete = await Task.find({
    isTemplate: { $ne: true },
    _id: { $nin: Array.from(keptTaskIds) },
  }).select('_id list title');
  console.log(`Tasks to delete: ${tasksToDelete.length}`);

  const deleteTaskIds = tasksToDelete.map((t) => t._id);

  // 4. Lists with tasks (kept or deleted) — used to figure out what becomes empty.
  // A list is kept if it's a workout list OR has at least one kept task.
  const listsWithKeptTasks = new Set(workoutListIds);
  for (const t of keptTasks) {
    if (t.list) listsWithKeptTasks.add(t.list.toString());
  }

  const allLists = await List.find({}).select('_id name type isDefault');
  const listsToDelete = allLists.filter(
    (l) => !listsWithKeptTasks.has(l._id.toString()) && !l.isDefault
  );
  console.log(`Lists to delete (empty after cleanup, not default): ${listsToDelete.length}`);

  // 5. Dependent records to remove for orphaned tasks.
  const completionsToDelete = await TaskCompletion.countDocuments({ task: { $in: deleteTaskIds } });
  const notesToDelete = await Note.countDocuments({ task: { $in: deleteTaskIds } });
  console.log(`TaskCompletions to delete: ${completionsToDelete}`);
  console.log(`Notes to delete: ${notesToDelete}`);

  // 6. DailyPlan / WeeklyPlan items: rewrite in place to drop references.
  const dailyPlans = await DailyPlan.find({ 'items.task': { $in: deleteTaskIds } }).select('_id items');
  const weeklyPlans = await WeeklyPlan.find({ 'items.task': { $in: deleteTaskIds } }).select('_id items');
  console.log(`DailyPlans to scrub: ${dailyPlans.length}`);
  console.log(`WeeklyPlans to scrub: ${weeklyPlans.length}`);

  if (!APPLY) {
    console.log('\nDry run complete. Re-run with --apply to delete.');
    await mongoose.disconnect();
    return;
  }

  // --- Deletes ---
  const deleteIdSet = new Set(deleteTaskIds.map((id) => id.toString()));

  const completionResult = await TaskCompletion.deleteMany({ task: { $in: deleteTaskIds } });
  console.log(`Deleted ${completionResult.deletedCount} task completions`);

  const noteResult = await Note.deleteMany({ task: { $in: deleteTaskIds } });
  console.log(`Deleted ${noteResult.deletedCount} notes`);

  let scrubbedDaily = 0;
  for (const plan of dailyPlans) {
    plan.items = plan.items.filter((i) => {
      const tid = i.task?._id ? i.task._id.toString() : i.task?.toString();
      return tid && !deleteIdSet.has(tid);
    });
    plan.markModified('items');
    await plan.save();
    scrubbedDaily++;
  }
  console.log(`Scrubbed ${scrubbedDaily} daily plans`);

  let scrubbedWeekly = 0;
  for (const plan of weeklyPlans) {
    plan.items = plan.items.filter((i) => {
      const tid = i.task?._id ? i.task._id.toString() : i.task?.toString();
      return tid && !deleteIdSet.has(tid);
    });
    plan.markModified('items');
    await plan.save();
    scrubbedWeekly++;
  }
  console.log(`Scrubbed ${scrubbedWeekly} weekly plans`);

  const taskResult = await Task.deleteMany({ _id: { $in: deleteTaskIds } });
  console.log(`Deleted ${taskResult.deletedCount} tasks`);

  const listResult = await List.deleteMany({
    _id: { $in: listsToDelete.map((l) => l._id) },
  });
  console.log(`Deleted ${listResult.deletedCount} now-empty lists`);

  // Also clear rolloverSnoozedUntil for kept tasks — fresh slate.
  const snoozeReset = await Task.updateMany(
    { _id: { $in: Array.from(keptTaskIds) }, rolloverSnoozedUntil: { $ne: null } },
    { $set: { rolloverSnoozedUntil: null } }
  );
  console.log(`Reset rolloverSnoozedUntil on ${snoozeReset.modifiedCount} kept tasks`);

  console.log('\n✅ Cleanup complete.');
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('Cleanup failed:', err);
  process.exit(1);
});
