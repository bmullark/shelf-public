const List = require('../models/List');
const Task = require('../models/Task');
const WorkoutSession = require('../models/WorkoutSession');
const ExerciseLog = require('../models/ExerciseLog');
const { findOwnedClient } = require('./trainerClientController');
const { cloneProgrammeForClient } = require('../utils/programmeCopy');
const { buildClientProgress } = require('../utils/clientProgress');
const { buildSessionBreakdown } = require('../utils/sessionBreakdown');
const { sendProgrammeAssignedNotification } = require('../utils/trainerNotifications');

// Marks every other current programme of this client as past.
const demoteCurrent = (trainerId, clientId, exceptId) =>
  List.updateMany(
    {
      owner: trainerId,
      'assignment.trainerClient': clientId,
      'assignment.status': { $ne: 'past' },
      _id: { $ne: exceptId },
    },
    { $set: { 'assignment.status': 'past', 'assignment.endedAt': new Date() } }
  );

const requireLinked = (client, res) => {
  if (client.clientUser) return true;
  res.status(400).json({ error: 'Client has no linked account yet' });
  return false;
};

// POST /trainer/clients/:clientId/programmes { programmeId }
const assignProgramme = async (req, res, next) => {
  try {
    const client = await findOwnedClient(req, res);
    if (!client || !requireLinked(client, res)) return;

    const sourceList = await List.findOne({
      _id: req.body.programmeId,
      owner: req.user._id,
      type: 'workout',
      archivedAt: null,
    });
    if (!sourceList) return res.status(404).json({ error: 'Programme not found' });

    const list = await cloneProgrammeForClient({
      sourceList,
      trainerId: req.user._id,
      trainerClient: { _id: client._id, clientUser: client.clientUser._id },
    });
    await demoteCurrent(req.user._id, client._id, list._id);
    sendProgrammeAssignedNotification(client.clientUser._id, list, req.user).catch((err) =>
      console.error('Programme assigned notification failed:', err)
    );
    res.status(201).json({ list });
  } catch (error) {
    next(error);
  }
};

// GET /trainer/clients/:clientId/progress?weeks=12
// Only sessions on trainer-owned programme copies — never the client's own
// private workouts.
const getClientProgress = async (req, res, next) => {
  try {
    const client = await findOwnedClient(req, res);
    if (!client) return;
    const weeks = Math.min(Math.max(parseInt(req.query.weeks, 10) || 12, 1), 52);
    const empty = buildClientProgress({ sessions: [], logs: [], weeks });
    if (!client.clientUser) return res.json({ ...empty, recentSessions: [] });

    const lists = await List.find({ owner: req.user._id, 'assignment.trainerClient': client._id }).select('_id name');
    const days = await Task.find({ list: { $in: lists.map((l) => l._id) }, parent: null }).select('_id title list');
    if (!days.length) return res.json({ ...empty, recentSessions: [] });

    const sessions = await WorkoutSession.find({
      user: client.clientUser._id,
      workoutDay: { $in: days.map((d) => d._id) },
    })
      .sort({ startTime: -1 })
      .lean();
    const logs = await ExerciseLog.find({ workoutSession: { $in: sessions.map((s) => s._id) } })
      .populate('exercise', 'title')
      .populate('substitutedExercise', 'title')
      .lean();

    const dayById = new Map(days.map((d) => [String(d._id), d]));
    const listById = new Map(lists.map((l) => [String(l._id), l]));
    const recentSessions = sessions.slice(0, 10).map((s) => {
      const day = dayById.get(String(s.workoutDay));
      return {
        _id: s._id,
        startTime: s.startTime,
        duration: s.duration,
        status: s.status,
        overallRPE: s.overallRPE,
        sessionName: day ? day.title : null,
        programmeName: day ? listById.get(String(day.list))?.name ?? null : null,
      };
    });

    res.json({ ...buildClientProgress({ sessions, logs, weeks }), recentSessions });
  } catch (error) {
    next(error);
  }
};

// PATCH /trainer/clients/:clientId/programmes/:listId { status: 'current' | 'past' }
const setProgrammeStatus = async (req, res, next) => {
  try {
    const client = await findOwnedClient(req, res);
    if (!client) return;
    const list = await List.findOne({
      _id: req.params.listId,
      owner: req.user._id,
      'assignment.trainerClient': client._id,
      archivedAt: null,
    });
    if (!list) return res.status(404).json({ error: 'Programme not found' });

    const current = req.body.status === 'current';
    list.assignment.status = req.body.status;
    list.assignment.endedAt = current ? null : list.assignment.endedAt || new Date();
    await list.save();
    if (current) await demoteCurrent(req.user._id, client._id, list._id);
    res.json({ list });
  } catch (error) {
    next(error);
  }
};

// GET /trainer/clients/:clientId/sessions/:sessionId — prescribed vs performed,
// only for sessions on this trainer's programmes.
const getClientSession = async (req, res, next) => {
  try {
    const client = await findOwnedClient(req, res);
    if (!client || !requireLinked(client, res)) return;

    const session = await WorkoutSession.findOne({ _id: req.params.sessionId, user: client.clientUser._id }).lean();
    const day = session && (await Task.findById(session.workoutDay).select('title list').lean());
    const list =
      day &&
      (await List.findOne({ _id: day.list, owner: req.user._id, 'assignment.trainerClient': client._id }).select('name').lean());
    if (!list) return res.status(404).json({ error: 'Session not found' });

    const [exercises, logs] = await Promise.all([
      Task.find({ parent: day._id, archivedAt: null }).select('title sortOrder metadata').lean(),
      ExerciseLog.find({ workoutSession: session._id })
        .populate('exercise', 'title sortOrder metadata')
        .populate('substitutedExercise', 'title')
        .lean(),
    ]);
    const breakdown = buildSessionBreakdown({ session, exercises, logs });
    res.json({
      ...breakdown,
      session: { ...breakdown.session, sessionName: day.title, programmeName: list.name, programmeId: list._id },
    });
  } catch (error) {
    next(error);
  }
};

// GET /programmes — the trainer's template programmes (not client copies).
const listProgrammes = async (req, res, next) => {
  try {
    const lists = await List.find({
      owner: req.user._id,
      type: 'workout',
      archivedAt: null,
      'assignment.trainerClient': null,
    }).sort({ updatedAt: -1 });

    const ids = lists.map((l) => l._id);
    const [sessionCounts, assignmentCounts] = await Promise.all([
      Task.aggregate([
        { $match: { list: { $in: ids }, parent: null, archivedAt: null } },
        { $group: { _id: '$list', count: { $sum: 1 } } },
      ]),
      List.aggregate([
        { $match: { 'assignment.sourceList': { $in: ids }, archivedAt: null } },
        { $group: { _id: '$assignment.sourceList', count: { $sum: 1 } } },
      ]),
    ]);
    const toMap = (rows) => new Map(rows.map((r) => [String(r._id), r.count]));
    const sessionsBy = toMap(sessionCounts);
    const assignedBy = toMap(assignmentCounts);

    res.json({
      programmes: lists.map((l) => ({
        ...l.toObject(),
        sessionCount: sessionsBy.get(String(l._id)) || 0,
        assignedCount: assignedBy.get(String(l._id)) || 0,
      })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { assignProgramme, setProgrammeStatus, getClientProgress, getClientSession, listProgrammes };
