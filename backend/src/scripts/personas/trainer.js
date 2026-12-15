// Persona 1: Dana, a personal trainer with 15 clients (docs/development/personas.md).
const Task = require('../../models/Task');
const Note = require('../../models/Note');
const TrainerClient = require('../../models/TrainerClient');
const Invitation = require('../../models/Invitation');
const User = require('../../models/User');
const { buildAppointmentTask } = require('../../utils/appointment');
const { createExerciseBank, createProgramme, createWorkoutHistory } = require('../showcase/coaching');
const { PROGRAMMES, CLIENTS, CLIENT_NOTES, sessionOffsets } = require('./trainerData');
const { OFFLINE_CLIENTS } = require('./cast');
const { dayAt } = require('./helpers');

const PROGRAMME_COLORS = { foundations: 4, hypertrophy: 3, runStrong: 2, rehab: 5, mobility: 1 };

async function appointments(coach, relationship, client, spec, now) {
  const [hour, minute] = spec.schedule.time.split(':').map(Number);
  const docs = sessionOffsets(spec.schedule, now).map((d) => ({
    ...buildAppointmentTask({
      startTime: dayAt(now, d, hour, minute),
      durationMinutes: spec.schedule.durationMinutes,
      kind: d === 7 || d === 8 ? 'check_in' : 'session',
      location: spec.schedule.location,
      trainerId: coach._id,
      trainerClient: relationship,
      clientUserId: client?._id,
    }),
    ...(d < 0 ? { state: 'done' } : {}),
  }));
  await Task.insertMany(docs);
}

async function seedClient(coach, bank, templates, spec, people, now) {
  const client = people[spec.key];
  const offline = OFFLINE_CLIENTS[spec.key];
  const who = client ?? offline;
  const status = spec.status ?? 'active';
  const relationship = await TrainerClient.create({
    trainer: coach._id,
    clientUser: status === 'active' ? client._id : null,
    name: who.name,
    email: who.email,
    status,
    goals: spec.goals,
    notes: spec.notes,
  });
  if (status === 'invited') {
    await Invitation.create({ type: 'trainer', channel: 'email', invitedBy: coach._id, trainerClient: relationship._id, email: who.email });
  }
  if (status !== 'active') return;

  const programmeSpec = PROGRAMMES[spec.programme];
  const copy = await createProgramme(coach, bank, {
    spec: programmeSpec,
    client,
    trainerClient: relationship,
    sourceList: templates[spec.programme]._id,
    assignedAt: dayAt(now, -21),
    color: PROGRAMME_COLORS[spec.programme],
  });
  if (spec.history) await createWorkoutHistory(client, copy, now, { spec: programmeSpec });
  await appointments(coach, relationship, client, spec, now);
  await Note.insertMany(
    (CLIENT_NOTES[spec.key] ?? []).map((n) => ({ ...n, author: coach._id, list: copy.list._id }))
  );
  await Promise.all([
    User.updateOne({ _id: coach._id }, { $addToSet: { contacts: client._id } }),
    User.updateOne({ _id: client._id }, { $addToSet: { contacts: coach._id } }),
  ]);
}

async function seedTrainer({ people, now }) {
  const coach = people.dana;
  const bank = await createExerciseBank(coach, Object.values(PROGRAMMES));
  const templates = {};
  for (const [key, spec] of Object.entries(PROGRAMMES)) {
    templates[key] = (await createProgramme(coach, bank, { spec, color: PROGRAMME_COLORS[key] })).list;
  }
  for (const spec of CLIENTS) await seedClient(coach, bank, templates, spec, people, now);
}

module.exports = { seedTrainer };
