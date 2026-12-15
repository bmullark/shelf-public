const Task = require('../models/Task');
const Logbook = require('../models/Logbook');
const Note = require('../models/Note');
const { canArchiveTask } = require('../utils/taskAccess');
const { programmeEditAllowed } = require('../utils/programmeAccess');

// Archiving and deleting tasks.

// Archive (soft-delete) a task, e.g. a workout session. Keeps the task and its
// children + completion history in the database — just hidden — so a session can
// be restored or rebuilt later. Pass `{ archived: false }` to restore.
const archiveTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    if (!await canArchiveTask(task, req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const archived = req.body?.archived !== false; // default true
    task.archivedAt = archived ? new Date() : null;
    await task.save();

    await Logbook.create({
      task: task._id,
      user: req.userId,
      event: 'updated', // logbook enum has no archive/restore event
    });

    res.json({ task });
  } catch (error) {
    next(error);
  }
};

// Delete task: its owner, or anyone who may edit the workout programme it's on
// (a client removing an exercise from their copy of a coach's programme).
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const isOwner = task.owner.toString() === req.userId.toString();
    if (!isOwner && (await programmeEditAllowed(task.list, req.userId)) !== true) {
      return res.status(403).json({ error: 'Only owner can delete task' });
    }

    // Create logbook entry before deletion
    await Logbook.create({
      task: task._id,
      user: req.userId,
      event: 'deleted',
    });

    await Task.findByIdAndDelete(req.params.id);
    await Note.deleteMany({ task: task._id });

    res.json({ message: 'Task deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  archiveTask,
  deleteTask,
};
