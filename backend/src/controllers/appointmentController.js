const Task = require('../models/Task');
const DailyPlan = require('../models/DailyPlan');
const { findOwnedClient } = require('./trainerClientController');
const { buildAppointmentTask } = require('../utils/appointment');

// An appointment is a dated Task (see docs/features/trainer-portal.md), so it
// shows on both users' calendars. Daily plans seed dated tasks only when first
// created, so an already-existing plan for that day gets it appended here.
async function addToExistingPlans(task) {
  const date = DailyPlan.normalizeDate(new Date(Number(task.startTime)));
  const plans = await DailyPlan.find({ user: { $in: task.assignees }, date });
  await Promise.all(plans.map((plan) => plan.addTask(task._id)));
}

const listAppointments = async (req, res, next) => {
  try {
    const client = await findOwnedClient(req, res);
    if (!client) return;
    const tasks = await Task.find({
      owner: req.user._id,
      'metadata.appointment.trainerClient': client._id,
      archivedAt: null,
    }).lean();
    const appointments = tasks.sort((a, b) => Number(a.startTime) - Number(b.startTime));
    res.json({ appointments });
  } catch (error) {
    next(error);
  }
};

const createAppointment = async (req, res, next) => {
  try {
    const client = await findOwnedClient(req, res);
    if (!client) return;
    const data = buildAppointmentTask({
      ...req.body,
      trainerId: req.user._id,
      trainerClient: client,
      clientUserId: client.clientUser ? client.clientUser._id : null,
    });
    const task = await Task.create(data);
    await addToExistingPlans(task);
    res.status(201).json({ appointment: task });
  } catch (error) {
    next(error);
  }
};

const deleteAppointment = async (req, res, next) => {
  try {
    const task = await Task.findOne({
      _id: req.params.taskId,
      owner: req.user._id,
      'metadata.appointment': { $exists: true },
    });
    if (!task) return res.status(404).json({ error: 'Appointment not found' });
    await DailyPlan.updateMany({ 'items.task': task._id }, { $pull: { items: { task: task._id } } });
    await task.deleteOne();
    res.json({ message: 'Appointment cancelled' });
  } catch (error) {
    next(error);
  }
};

module.exports = { listAppointments, createAppointment, deleteAppointment };
