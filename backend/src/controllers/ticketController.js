const Ticket = require('../models/Ticket');
const { createTicket, tooManyRecentTickets, toReporterTicket, toTriageTicket } = require('../utils/tickets');
const { MAX_TICKETS_PER_DAY } = require('../config/tickets');
const { syncTicketTaskSafely } = require('../utils/ticketTasks');

/** POST /tickets — anyone signed in can report a bug. */
const reportBug = async (req, res, next) => {
  try {
    if (await tooManyRecentTickets(req.user._id)) {
      return res.status(429).json({ error: `You can send up to ${MAX_TICKETS_PER_DAY} reports a day. Thanks for all of them!` });
    }
    const { title, description, expected, severity, context } = req.body;
    const ticket = await createTicket({ reporterId: req.user._id, title, description, expected, severity, context });
    await syncTicketTaskSafely(ticket);
    res.status(201).json({ ticket: toReporterTicket(ticket) });
  } catch (error) {
    next(error);
  }
};

/** GET /tickets/mine — the caller's own reports, newest first. */
const myTickets = async (req, res, next) => {
  try {
    const tickets = await Ticket.find({ reporter: req.user._id }).sort({ number: -1 }).limit(50);
    res.json({ tickets: tickets.map(toReporterTicket) });
  } catch (error) {
    next(error);
  }
};

/** GET /tickets — admins: every ticket with its triage state, newest first. */
const listTickets = async (req, res, next) => {
  try {
    const filter = req.query.status ? { status: req.query.status } : {};
    const tickets = await Ticket.find(filter).sort({ number: -1 }).limit(200);
    res.json({ tickets: tickets.map(toTriageTicket) });
  } catch (error) {
    next(error);
  }
};

module.exports = { reportBug, myTickets, listTickets };
