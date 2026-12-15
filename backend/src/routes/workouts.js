const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { WorkoutSession, ExerciseLog, Task, List } = require('../models');
const { canReadTask } = require('../utils/taskAccess');
const { resumeCutoff } = require('../utils/workoutSessionProgress');
const { buildSessionBreakdown } = require('../utils/sessionBreakdown');

// ========== Workout Sessions ==========

/** In-progress sessions started before `cutoff` were left open; close them as abandoned. */
const abandonStaleSessions = (userId, cutoff) =>
  WorkoutSession.updateMany(
    { user: userId, status: 'in_progress', startTime: { $lt: cutoff } },
    { $set: { status: 'abandoned', endTime: cutoff } },
  );

// Start a workout session, or resume today's unfinished one for the same day
router.post('/sessions', authenticate, async (req, res) => {
  try {
    const { workoutDayId, phaseId } = req.body;

    const workoutDay = await Task.findById(workoutDayId);
    if (!workoutDay) {
      return res.status(404).json({ error: 'Workout day not found' });
    }
    if (!await canReadTask(workoutDay, req.user._id)) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Pick up an unfinished session instead of starting a second, empty one.
    const cutoff = resumeCutoff();
    await abandonStaleSessions(req.user._id, cutoff);
    const open = await WorkoutSession.findOne({
      user: req.user._id,
      workoutDay: workoutDayId,
      status: 'in_progress',
      startTime: { $gte: cutoff },
    }).sort('-startTime');
    if (open) {
      return res.status(200).json({ session: open, resumed: true });
    }

    const exercises = await Task.find({ parent: workoutDayId });

    const session = await WorkoutSession.create({
      user: req.user._id,
      workoutDay: workoutDayId,
      phase: phaseId,
      totalExercises: exercises.length,
      completedExercises: 0,
      skippedExercises: 0,
      metadata: {
        deviceType: req.body.deviceType || 'web',
        appVersion: req.body.appVersion,
      },
    });

    res.status(201).json({ session, resumed: false });
  } catch (error) {
    console.error('Error creating workout session:', error);
    res.status(500).json({ error: 'Failed to create workout session' });
  }
});

// Get a workout session by ID
router.get('/sessions/:sessionId', authenticate, async (req, res) => {
  try {
    const session = await WorkoutSession.findById(req.params.sessionId)
      .populate('workoutDay', 'title description metadata')
      .populate('phase', 'name color type')
      .populate({
        path: 'exerciseLogs',
        populate: [
          { path: 'exercise', select: 'title metadata' },
          { path: 'substitutedExercise', select: 'title description metadata' },
        ],
      });

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Verify user owns this session
    if (session.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.json({ session });
  } catch (error) {
    console.error('Error fetching workout session:', error);
    res.status(500).json({ error: 'Failed to fetch workout session' });
  }
});

// One of your own sessions, summed up: totals and per-exercise sets (the coach's breakdown, for the athlete).
router.get('/sessions/:sessionId/breakdown', authenticate, async (req, res) => {
  try {
    const session = await WorkoutSession.findOne({ _id: req.params.sessionId, user: req.user._id }).lean();
    const day = session && (await Task.findById(session.workoutDay).select('title list').lean());
    if (!day) return res.status(404).json({ error: 'Session not found' });
    const [list, exercises, logs] = await Promise.all([
      List.findById(day.list).select('name').lean(),
      Task.find({ parent: day._id, archivedAt: null }).select('title sortOrder metadata').lean(),
      ExerciseLog.find({ workoutSession: session._id })
        .populate('exercise', 'title sortOrder metadata')
        .populate('substitutedExercise', 'title')
        .lean(),
    ]);
    const breakdown = buildSessionBreakdown({ session, exercises, logs });
    res.json({
      ...breakdown,
      session: { ...breakdown.session, sessionName: day.title, programmeName: list?.name ?? '', programmeId: list?._id ?? '' },
    });
  } catch (error) {
    console.error('Error fetching workout session breakdown:', error);
    res.status(500).json({ error: 'Failed to fetch workout session' });
  }
});

// Get user's workout sessions (history)
router.get('/sessions', authenticate, async (req, res) => {
  try {
    const { workoutDayId, phaseId, status, limit = 20, offset = 0 } = req.query;

    const query = { user: req.user._id };

    if (workoutDayId) {
      query.workoutDay = workoutDayId;
    }
    if (phaseId) {
      query.phase = phaseId;
    }
    if (status) {
      query.status = status;
    }

    await abandonStaleSessions(req.user._id, resumeCutoff());

    const sessions = await WorkoutSession.find(query)
      .sort('-startTime')
      .limit(parseInt(limit))
      .skip(parseInt(offset))
      .populate('workoutDay', 'title description metadata')
      .populate('phase', 'name color type');

    const total = await WorkoutSession.countDocuments(query);

    res.json({
      sessions,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: offset + sessions.length < total,
      },
    });
  } catch (error) {
    console.error('Error fetching workout sessions:', error);
    res.status(500).json({ error: 'Failed to fetch workout sessions' });
  }
});

// Update a workout session
router.patch('/sessions/:sessionId', authenticate, async (req, res) => {
  try {
    const session = await WorkoutSession.findById(req.params.sessionId);

    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Verify user owns this session
    if (session.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const { status, notes, overallRPE, endTime, metadata } = req.body;

    if (status) {
      session.status = status;
      if (status === 'completed' || status === 'abandoned') {
        session.endTime = endTime || new Date();
        session.calculateDuration();
      }
    }

    if (notes !== undefined) session.notes = notes;
    if (overallRPE !== undefined) session.overallRPE = overallRPE;
    if (metadata) session.metadata = { ...session.metadata, ...metadata };

    await session.save();

    // Update progress
    await session.updateProgress();

    // Check for personal records if session completed
    if (status === 'completed') {
      await session.checkPersonalRecords();
    }

    res.json({ session });
  } catch (error) {
    console.error('Error updating workout session:', error);
    res.status(500).json({ error: 'Failed to update workout session' });
  }
});

// ========== Exercise Logging ==========

// Get or create exercise log for a session
router.post('/sessions/:sessionId/exercises/:exerciseId/log', authenticate, async (req, res) => {
  try {
    const { sessionId, exerciseId } = req.params;
    // The exercise actually performed when swapped. `undefined` = caller has no
    // opinion (leave as-is); `null`/'' = explicitly clear a prior substitution.
    const { substitutedExerciseId } = req.body || {};

    // Verify session exists and user owns it
    const session = await WorkoutSession.findById(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    if (session.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Check if log already exists
    let log = await ExerciseLog.findOne({
      workoutSession: sessionId,
      exercise: exerciseId,
      user: req.user._id,
    });

    if (!log) {
      // Create new log
      log = await ExerciseLog.create({
        user: req.user._id,
        workoutSession: sessionId,
        exercise: exerciseId,
        substitutedExercise: substitutedExerciseId || undefined,
        sets: [],
      });
    } else if (substitutedExerciseId !== undefined) {
      // Keep an existing log's substitution in sync with the current swap state.
      const next = substitutedExerciseId || null;
      if ((log.substitutedExercise?.toString() || null) !== next) {
        log.substitutedExercise = next;
        await log.save();
      }
    }

    res.json({ log });
  } catch (error) {
    console.error('Error getting/creating exercise log:', error);
    res.status(500).json({ error: 'Failed to get/create exercise log' });
  }
});

// Log a set for an exercise
router.post('/exercise-logs/:logId/sets', authenticate, async (req, res) => {
  try {
    const log = await ExerciseLog.findById(req.params.logId);

    if (!log) {
      return res.status(404).json({ error: 'Exercise log not found' });
    }

    // Verify user owns this log
    if (log.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const { setNumber, weight, reps, rpe, notes } = req.body;

    // Check if set already exists
    const existingSetIndex = log.sets.findIndex(s => s.setNumber === setNumber);

    const setData = {
      setNumber,
      weight,
      reps,
      rpe,
      notes,
      completed: true,
      timestamp: new Date(),
    };

    if (existingSetIndex >= 0) {
      // Update existing set
      log.sets[existingSetIndex] = setData;
    } else {
      // Add new set
      log.sets.push(setData);
    }

    // Sort sets by setNumber
    log.sets.sort((a, b) => a.setNumber - b.setNumber);

    await log.save();

    // Update session progress
    const session = await WorkoutSession.findById(log.workoutSession);
    if (session) {
      await session.updateProgress();
    }

    res.json({ log });
  } catch (error) {
    console.error('Error logging set:', error);
    res.status(500).json({ error: 'Failed to log set' });
  }
});

// Update a logged set
router.patch('/exercise-logs/:logId/sets/:setNumber', authenticate, async (req, res) => {
  try {
    const log = await ExerciseLog.findById(req.params.logId);

    if (!log) {
      return res.status(404).json({ error: 'Exercise log not found' });
    }

    // Verify user owns this log
    if (log.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const setNumber = parseInt(req.params.setNumber);
    const setIndex = log.sets.findIndex(s => s.setNumber === setNumber);

    if (setIndex === -1) {
      return res.status(404).json({ error: 'Set not found' });
    }

    const { weight, reps, rpe, notes, completed } = req.body;

    if (weight !== undefined) log.sets[setIndex].weight = weight;
    if (reps !== undefined) log.sets[setIndex].reps = reps;
    if (rpe !== undefined) log.sets[setIndex].rpe = rpe;
    if (notes !== undefined) log.sets[setIndex].notes = notes;
    if (completed !== undefined) log.sets[setIndex].completed = completed;

    await log.save();

    res.json({ log });
  } catch (error) {
    console.error('Error updating set:', error);
    res.status(500).json({ error: 'Failed to update set' });
  }
});

// Mark exercise as completed or skipped
router.patch('/exercise-logs/:logId', authenticate, async (req, res) => {
  try {
    const log = await ExerciseLog.findById(req.params.logId);

    if (!log) {
      return res.status(404).json({ error: 'Exercise log not found' });
    }

    // Verify user owns this log
    if (log.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const { completed, skipped, skipReason, notes } = req.body;

    if (completed !== undefined) log.completed = completed;
    if (skipped !== undefined) log.skipped = skipped;
    if (skipReason !== undefined) log.skipReason = skipReason;
    if (notes !== undefined) log.notes = notes;

    await log.save();

    // Update session progress
    const session = await WorkoutSession.findById(log.workoutSession);
    if (session) {
      await session.updateProgress();
    }

    res.json({ log });
  } catch (error) {
    console.error('Error updating exercise log:', error);
    res.status(500).json({ error: 'Failed to update exercise log' });
  }
});

// ========== Exercise History & Analytics ==========

// Get exercise history
router.get('/exercises/:exerciseId/history', authenticate, async (req, res) => {
  try {
    const { exerciseId } = req.params;
    const { limit = 10 } = req.query;

    const history = await ExerciseLog.getRecentHistory(
      req.user._id,
      exerciseId,
      parseInt(limit)
    );

    res.json({ history });
  } catch (error) {
    console.error('Error fetching exercise history:', error);
    res.status(500).json({ error: 'Failed to fetch exercise history' });
  }
});

// Get personal best for an exercise
router.get('/exercises/:exerciseId/personal-best', authenticate, async (req, res) => {
  try {
    const { exerciseId } = req.params;
    const { metric = 'weight' } = req.query;

    const personalBest = await ExerciseLog.getPersonalBest(
      req.user._id,
      exerciseId,
      metric
    );

    res.json({ personalBest });
  } catch (error) {
    console.error('Error fetching personal best:', error);
    res.status(500).json({ error: 'Failed to fetch personal best' });
  }
});

// Get exercise details with history and personal best
router.get('/exercises/:exerciseId/details', authenticate, async (req, res) => {
  try {
    const { exerciseId } = req.params;

    const exercise = await Task.findById(exerciseId);
    if (!exercise) {
      return res.status(404).json({ error: 'Exercise not found' });
    }

    const [recentHistory, weightPB, repsPB, volumePB] = await Promise.all([
      ExerciseLog.getRecentHistory(req.user._id, exerciseId, 10),
      ExerciseLog.getPersonalBest(req.user._id, exerciseId, 'weight'),
      ExerciseLog.getPersonalBest(req.user._id, exerciseId, 'reps'),
      ExerciseLog.getPersonalBest(req.user._id, exerciseId, 'volume'),
    ]);

    // Calculate average performance from recent history — but only from sessions
    // whose sets reflect THIS exercise (not the ones where it was prescribed then
    // swapped away, whose weights belong to a different movement).
    let avgWeight = 0;
    let avgReps = 0;
    let count = 0;

    recentHistory.forEach(log => {
      if (!ExerciseLog.reflectsExercise(log, exerciseId)) return;
      log.sets.forEach(set => {
        if (set.completed && set.weight && set.reps) {
          avgWeight += set.weight;
          avgReps += set.reps;
          count++;
        }
      });
    });

    const averagePerformance = count > 0 ? {
      weight: Math.round(avgWeight / count * 10) / 10,
      reps: Math.round(avgReps / count * 10) / 10,
    } : null;

    res.json({
      exercise,
      recentLogs: recentHistory,
      personalBest: {
        weight: weightPB,
        reps: repsPB,
        volume: volumePB,
      },
      averagePerformance,
    });
  } catch (error) {
    console.error('Error fetching exercise details:', error);
    res.status(500).json({ error: 'Failed to fetch exercise details' });
  }
});

// Get all exercises for a workout day
router.get('/workout-days/:workoutDayId/exercises', authenticate, async (req, res) => {
  try {
    const { workoutDayId } = req.params;

    const workoutDay = await Task.findById(workoutDayId).populate('list');
    if (!workoutDay) {
      return res.status(404).json({ error: 'Workout day not found' });
    }

    let exercises = [];

    // First try to find exercises as child tasks (parent field)
    exercises = await Task.find({ parent: workoutDayId })
      .sort('metadata.workout.setGroup metadata.workout.exerciseId');

    console.log(`Workout ${workoutDayId}: Found ${exercises.length} child exercises`);

    // If no child exercises found, check if there's a list with exercises
    if (exercises.length === 0 && workoutDay.list) {
      const listId = typeof workoutDay.list === 'string' ? workoutDay.list : workoutDay.list._id;
      const list = await List.findById(listId);

      console.log(`Workout ${workoutDayId}: Checking list ${listId}, found ${list?.items?.length || 0} items`);

      if (list && list.items && list.items.length > 0) {
        // Get task IDs from list items array
        const taskIds = list.items.map(item => item.task).filter(id => id != null);

        console.log(`Workout ${workoutDayId}: Fetching ${taskIds.length} tasks from list.items`);

        // Fetch the actual tasks
        if (taskIds.length > 0) {
          exercises = await Task.find({ _id: { $in: taskIds } })
            .sort('metadata.workout.setGroup metadata.workout.exerciseId');

          console.log(`Workout ${workoutDayId}: Found ${exercises.length} exercises from list.items`);
        }
      }

      // Fallback: Check for tasks that have this list as their list field
      // (Some lists store exercises via task.list instead of list.items)
      if (exercises.length === 0) {
        console.log(`Workout ${workoutDayId}: Checking for tasks with list field`);

        // Find tasks with this list, excluding the workout day task itself
        exercises = await Task.find({
          list: listId,
          _id: { $ne: workoutDayId }
        }).sort('metadata.workout.setGroup metadata.workout.exerciseId');

        console.log(`Workout ${workoutDayId}: Found ${exercises.length} exercises via task.list field`);
      }
    }

    console.log(`Workout ${workoutDayId}: Returning ${exercises.length} total exercises`);

    // Group exercises by type (warmup vs main exercises)
    const warmup = exercises.filter(e => e.metadata?.workout?.type === 'warmup');
    const main = exercises.filter(e => e.metadata?.workout?.type === 'exercise');
    const cooldown = exercises.filter(e => e.metadata?.workout?.type === 'cooldown');

    res.json({
      workoutDay,
      exercises: {
        warmup,
        main,
        cooldown,
        all: exercises,
      },
    });
  } catch (error) {
    console.error('Error fetching workout exercises:', error);
    res.status(500).json({ error: 'Failed to fetch workout exercises' });
  }
});

module.exports = router;
