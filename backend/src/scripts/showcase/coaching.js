const Type = require('../../models/Type');
const Task = require('../../models/Task');
const List = require('../../models/List');
const TrainerClient = require('../../models/TrainerClient');
const Invitation = require('../../models/Invitation');
const WorkoutSession = require('../../models/WorkoutSession');
const ExerciseLog = require('../../models/ExerciseLog');
const { buildAppointmentTask } = require('../../utils/appointment');
const { PROGRAMME, PENDING_CLIENT, dayAt, workoutHistory, loggedSets } = require('./data');

const exerciseMeta = (ex) => ({
  type: 'exercise',
  sets: ex.sets,
  reps: ex.reps,
  rest: ex.rest,
  ...(ex.setGroup ? { setGroup: ex.setGroup } : {}),
});

/** Coach's exercise bank: one template per exercise across the programmes. */
async function createExerciseBank(coach, programmes = [PROGRAMME]) {
  let exerciseType = await Type.findOne({ name: 'exercise' });
  if (!exerciseType) exerciseType = await Type.create({ name: 'exercise', format: 'checkbox' });
  const titles = [...new Set(programmes.flatMap((p) => p.sessions.flatMap((s) => s.exercises.map((e) => e.title))))];
  const docs = await Task.insertMany(
    titles.map((title) => ({ title, owner: coach._id, isTemplate: true, state: 'todo', type: exerciseType._id }))
  );
  return new Map(docs.map((d) => [d.title, d._id]));
}

/** Programme List → session Tasks → exercise children. `client` makes it an assigned copy. */
async function createProgramme(coach, bank, { spec = PROGRAMME, client, trainerClient, sourceList, assignedAt, color = 4 } = {}) {
  const members = client ? [coach._id, client._id] : [coach._id];
  const list = await List.create({
    name: spec.name,
    type: 'workout',
    color,
    owner: coach._id,
    members,
    admins: [coach._id],
    settings: { workout: { kind: 'programme', defaultWeightUnit: 'kg' } },
    ...(client
      ? { assignment: { sourceList, trainerClient: trainerClient._id, client: client._id, assignedAt: assignedAt ?? dayAt(new Date(), -15) } }
      : {}),
  });

  const assigned = client
    ? { assignees: [client._id], assigneeStatus: { [String(client._id)]: 'accepted' } }
    : {};
  const sessions = [];
  for (const [index, session] of spec.sessions.entries()) {
    const day = await Task.create({
      title: session.title,
      description: index === 0 ? spec.description : '',
      owner: coach._id,
      list: list._id,
      state: 'todo',
      sortOrder: index,
      metadata: { workout: { phase: spec.name, totalExercises: session.exercises.length } },
      ...assigned,
    });
    const exercises = await Task.insertMany(
      session.exercises.map((ex, i) => ({
        title: ex.title,
        owner: coach._id,
        list: list._id,
        parent: day._id,
        state: 'todo',
        sortOrder: i,
        templateRef: bank.get(ex.title),
        metadata: { workout: exerciseMeta(ex) },
        ...assigned,
      }))
    );
    sessions.push({ day, exercises });
  }
  return { list, sessions };
}

/** Completed sessions with logged sets, so history, charts and "next session" have data. */
async function createWorkoutHistory(client, programme, now, { spec: programmeSpec = PROGRAMME, daysAgo } = {}) {
  for (const entry of workoutHistory(now, { sessionCount: programmeSpec.sessions.length, daysAgo })) {
    const { day, exercises } = programme.sessions[entry.sessionIndex];
    const spec = programmeSpec.sessions[entry.sessionIndex].exercises;
    const session = await WorkoutSession.create({
      user: client._id,
      workoutDay: day._id,
      phase: programme.list._id,
      startTime: entry.startTime,
      endTime: new Date(entry.startTime.getTime() + entry.durationMinutes * 60 * 1000),
      duration: entry.durationMinutes,
      status: 'completed',
      totalExercises: exercises.length,
      completedExercises: exercises.length,
      metadata: { deviceType: 'ios' },
    });
    await ExerciseLog.insertMany(
      exercises.map((exercise, i) => ({
        user: client._id,
        workoutSession: session._id,
        exercise: exercise._id,
        sets: loggedSets(spec[i], entry.occurrence).map((s) => ({ ...s, timestamp: entry.startTime })),
        completed: true,
        createdAt: entry.startTime,
      }))
    );
  }
}

/**
 * Coach Jordan: exercise bank, a template programme, Alex as an active client
 * with an assigned copy, history and an upcoming appointment, plus a second client
 * whose invite is still pending.
 */
async function seedCoaching({ coach, client, now }) {
  const bank = await createExerciseBank(coach);
  const template = await createProgramme(coach, bank);

  const relationship = await TrainerClient.create({
    trainer: coach._id,
    clientUser: client._id,
    name: client.name,
    email: client.email,
    status: 'active',
    goals: 'Get stronger and more consistent: three sessions a week.',
    notes: 'Prefers early mornings. Mild left knee niggle: keep lunges controlled.',
  });
  const copy = await createProgramme(coach, bank, { client, trainerClient: relationship, sourceList: template.list._id });
  await createWorkoutHistory(client, copy, now);

  await Task.create(
    buildAppointmentTask({
      startTime: dayAt(now, 3, 7, 30),
      durationMinutes: 60,
      kind: 'check_in',
      location: 'Riverside Gym',
      notes: 'Four-week check-in: review progress and set the next block.',
      trainerId: coach._id,
      trainerClient: relationship,
      clientUserId: client._id,
    })
  );

  const pending = await TrainerClient.create({
    trainer: coach._id,
    name: PENDING_CLIENT.name,
    email: PENDING_CLIENT.email,
    goals: PENDING_CLIENT.goals,
    status: 'invited',
  });
  await Invitation.create({
    type: 'trainer',
    channel: 'email',
    invitedBy: coach._id,
    trainerClient: pending._id,
    email: PENDING_CLIENT.email,
  });

  const nextSession = copy.sessions[workoutHistory(now).length % PROGRAMME.sessions.length].day;
  return { programmeList: copy.list, nextSession };
}

module.exports = { seedCoaching, createExerciseBank, createProgramme, createWorkoutHistory };
