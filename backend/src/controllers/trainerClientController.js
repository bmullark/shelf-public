const TrainerClient = require('../models/TrainerClient');
const List = require('../models/List');
const Task = require('../models/Task');
const WorkoutSession = require('../models/WorkoutSession');
const { inviteSummaries, issueTrainerInvite } = require('../utils/trainerInviteService');

const PROFILE_FIELDS = ['name', 'email', 'phone', 'goals', 'notes', 'status'];
const BILLING_FIELDS = ['plan', 'rate', 'currency', 'sessionsRemaining'];
const DAY_MS = 24 * 60 * 60 * 1000;

const populateClientUser = (query) => query.populate('clientUser', 'name email image_url');

// Loads a TrainerClient scoped to the requesting trainer, or sends 404.
async function findOwnedClient(req, res) {
  const client = await populateClientUser(
    TrainerClient.findOne({ _id: req.params.clientId, trainer: req.user._id })
  );
  if (!client) res.status(404).json({ error: 'Client not found' });
  return client;
}

// Current programme first, then past ones newest-first.
async function assignedLists(trainerId, trainerClientId) {
  const lists = await List.find({ owner: trainerId, 'assignment.trainerClient': trainerClientId, archivedAt: null })
    .select('name color assignment createdAt')
    .sort({ 'assignment.assignedAt': -1 });
  const isPast = (l) => l.assignment?.status === 'past';
  return [...lists.filter((l) => !isPast(l)), ...lists.filter(isPast)];
}

async function clientOverviewStats(trainerId, client) {
  const lists = await assignedLists(trainerId, client._id);
  const current = lists.find((l) => l.assignment?.status !== 'past');
  const stats = {
    programmes: lists.length,
    currentProgramme: current ? current.name : null,
    lastSessionAt: null,
    sessionsLast30Days: 0,
    nextAppointmentAt: null,
  };

  if (client.clientUser && lists.length) {
    const dayIds = await Task.find({ list: { $in: lists.map((l) => l._id) }, parent: null }).distinct('_id');
    const userId = client.clientUser._id || client.clientUser;
    const [last, recent] = await Promise.all([
      WorkoutSession.findOne({ user: userId, workoutDay: { $in: dayIds }, status: 'completed' })
        .sort({ startTime: -1 })
        .select('startTime'),
      WorkoutSession.countDocuments({
        user: userId,
        workoutDay: { $in: dayIds },
        status: 'completed',
        startTime: { $gte: new Date(Date.now() - 30 * DAY_MS) },
      }),
    ]);
    stats.lastSessionAt = last ? last.startTime : null;
    stats.sessionsLast30Days = recent;
  }

  const upcoming = await Task.find({
    owner: trainerId,
    'metadata.appointment.trainerClient': client._id,
    archivedAt: null,
  }).select('startTime');
  const next = upcoming
    .map((t) => Number(t.startTime))
    .filter((ms) => ms >= Date.now())
    .sort((a, b) => a - b)[0];
  stats.nextAppointmentAt = next ? new Date(next).toISOString() : null;
  return stats;
}

// Creating a client must succeed even if the invite can't be issued.
async function sendInviteSafely(client, trainer) {
  try {
    return await issueTrainerInvite(client, trainer);
  } catch (err) {
    console.error('Failed to issue trainer invite:', err.message);
    return { invite: null, url: null, emailSent: false };
  }
}

const listClients = async (req, res, next) => {
  try {
    const filter = { trainer: req.user._id };
    if (req.query.includeArchived !== 'true') filter.status = { $ne: 'archived' };
    const clients = await populateClientUser(TrainerClient.find(filter).sort({ name: 1 }));
    const invites = await inviteSummaries(clients);
    const withStats = await Promise.all(
      clients.map(async (c) => ({
        ...c.toObject(),
        stats: await clientOverviewStats(req.user._id, c),
        invite: invites.get(c._id.toString()) ?? null,
      }))
    );
    res.json({ clients: withStats });
  } catch (error) {
    next(error);
  }
};

const createClient = async (req, res, next) => {
  try {
    const data = Object.fromEntries(PROFILE_FIELDS.filter((f) => req.body[f] !== undefined).map((f) => [f, req.body[f]]));
    const email = data.email ? String(data.email).toLowerCase().trim() : null;

    if (email && (await TrainerClient.exists({ trainer: req.user._id, email }))) {
      return res.status(409).json({ error: 'You already have a client with this email' });
    }

    // Never link on email match: the client is linked only when they accept the invite.
    const client = await TrainerClient.create({ ...data, email, trainer: req.user._id, clientUser: null, status: 'invited' });
    const sent = email ? await sendInviteSafely(client, req.user) : { invite: null, url: null, emailSent: false };
    res.status(201).json({ client: { ...client.toObject(), invite: sent.invite }, inviteUrl: sent.url, emailSent: sent.emailSent });
  } catch (error) {
    next(error);
  }
};

const getClient = async (req, res, next) => {
  try {
    const client = await findOwnedClient(req, res);
    if (!client) return;
    const [programmes, stats] = await Promise.all([
      assignedLists(req.user._id, client._id),
      clientOverviewStats(req.user._id, client),
    ]);
    const invite = (await inviteSummaries([client])).get(client._id.toString()) ?? null;
    res.json({ client: { ...client.toObject(), stats, invite }, programmes });
  } catch (error) {
    next(error);
  }
};

const updateClient = async (req, res, next) => {
  try {
    const client = await findOwnedClient(req, res);
    if (!client) return;
    for (const field of PROFILE_FIELDS) {
      if (req.body[field] !== undefined) client[field] = req.body[field];
    }
    if (req.body.billing) {
      for (const field of BILLING_FIELDS) {
        if (req.body.billing[field] !== undefined) client.billing[field] = req.body.billing[field];
      }
    }
    const emailChanged = client.isModified('email');
    await client.save();
    await client.populate('clientUser', 'name email image_url');
    // A corrected email on a not-yet-linked client re-issues the invite to the new address.
    const sent = emailChanged && client.email && !client.clientUser ? await sendInviteSafely(client, req.user) : null;
    res.json({ client, ...(sent && { inviteUrl: sent.url, emailSent: sent.emailSent }) });
  } catch (error) {
    next(error);
  }
};

const archiveClient = async (req, res, next) => {
  try {
    const client = await findOwnedClient(req, res);
    if (!client) return;
    client.status = 'archived';
    await client.save();
    res.json({ client });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  findOwnedClient,
  listClients,
  createClient,
  getClient,
  updateClient,
  archiveClient,
};
