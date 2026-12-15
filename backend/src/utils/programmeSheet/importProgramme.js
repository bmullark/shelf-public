const Task = require('../../models/Task');
const List = require('../../models/List');
const Type = require('../../models/Type');
const { inferMuscleGroups } = require('../../config/muscleGroups');
const { exerciseKey } = require('./parseValues');
const {
  exerciseWorkoutMetadata,
  sessionWorkoutMetadata,
  sessionDescription,
  bankExerciseData,
} = require('./toTaskData');

async function exerciseTypeDoc() {
  return (
    (await Type.findOne({ name: 'exercise' })) ||
    Type.create({ name: 'exercise', format: 'checkbox' })
  );
}

// Matches each parsed exercise to the bank (by normalised title) and creates the
// missing ones. Returns Map<exerciseKey, bankTask> plus the names created.
async function upsertBankExercises(parsed, ownerId) {
  const type = await exerciseTypeDoc();
  const bank = await Task.find({ type: type._id, isTemplate: true }).select('title metadata');
  const byKey = new Map(bank.map((t) => [exerciseKey(t.title), t]));
  const created = [];

  for (const session of parsed.sessions) {
    for (const ex of session.exercises) {
      const key = exerciseKey(ex.name);
      if (byKey.has(key)) continue;
      const doc = await Task.create({
        ...bankExerciseData(ex, inferMuscleGroups(ex.name)),
        type: type._id,
        owner: ownerId,
      });
      byKey.set(key, doc);
      created.push(ex.name);
    }
  }
  return { byKey, created };
}

// Creates the programme List → session Tasks → exercise Tasks. Skips (returns
// `existing`) when the owner already has a workout programme with this name, so
// re-running an import is safe.
async function importProgramme(parsed, { ownerId, name, color = 2 }) {
  const existing = await List.findOne({ owner: ownerId, name, type: 'workout', archivedAt: null });
  if (existing) return { list: existing, existing: true, createdExercises: [], sessions: 0, exercises: 0 };

  const { byKey, created } = await upsertBankExercises(parsed, ownerId);

  const list = await List.create({
    name,
    type: 'workout',
    color,
    owner: ownerId,
    members: [ownerId],
    settings: { allowMemberAdd: false, trackHistory: true, workout: { kind: 'programme' } },
  });

  let exerciseCount = 0;
  for (const [index, session] of parsed.sessions.entries()) {
    const day = await Task.create({
      title: session.title,
      description: sessionDescription(session),
      owner: ownerId,
      assignees: [ownerId],
      list: list._id,
      state: 'todo',
      sortOrder: index,
      metadata: { workout: sessionWorkoutMetadata(session, name) },
    });

    for (const [i, ex] of session.exercises.entries()) {
      const bankTask = byKey.get(exerciseKey(ex.name));
      await Task.create({
        title: ex.name,
        description: ex.notes.join('\n'),
        ...(bankTask ? { type: bankTask._id } : {}),
        owner: ownerId,
        assignees: [ownerId],
        list: list._id,
        parent: day._id,
        state: 'todo',
        sortOrder: i,
        metadata: { workout: exerciseWorkoutMetadata(ex) },
      });
      exerciseCount++;
    }
  }

  return {
    list,
    existing: false,
    createdExercises: created,
    sessions: parsed.sessions.length,
    exercises: exerciseCount,
  };
}

module.exports = { importProgramme, upsertBankExercises };
