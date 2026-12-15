const Ticket = require('../models/Ticket');
const {
  toTriageTicket,
  claimTicket,
  claimTickets,
  recordAssessment,
  recordFix,
  releaseTicket,
  closeTicket,
} = require('../utils/tickets');
const { syncTicketTaskSafely } = require('../utils/ticketTasks');

// Machine-facing ticket triage, used by the n8n workflow (Claude API) and by
// Claude Code through integrations/triage/tickets.js. Token scope: tickets:triage.

const notFound = (res, number) => res.status(404).json({ error: `Ticket #${number} not found or not in a state for this` });
const by = (req) => req.body.by || 'claude-api';

const listTickets = async (req, res, next) => {
  try {
    const { status = 'new', limit = 20 } = req.query;
    const tickets = await Ticket.find({ status }).sort({ number: 1 }).limit(Number(limit));
    res.json({ tickets: tickets.map(toTriageTicket) });
  } catch (error) {
    next(error);
  }
};

const getTicket = async (req, res, next) => {
  try {
    const ticket = await Ticket.findOne({ number: req.params.number });
    if (!ticket) return notFound(res, req.params.number);
    res.json({ ticket: { ...toTriageTicket(ticket), events: ticket.events } });
  } catch (error) {
    next(error);
  }
};

/** POST /tickets/claim — claims up to `limit` of the oldest claimable tickets. */
const claimNext = async (req, res, next) => {
  try {
    const tickets = await claimTickets({ limit: req.body.limit ?? 5, by: by(req) });
    res.json({ tickets: tickets.map(toTriageTicket) });
  } catch (error) {
    next(error);
  }
};

const claimOne = async (req, res, next) => {
  try {
    const ticket = await claimTicket({ number: Number(req.params.number), by: by(req) });
    if (!ticket) return res.status(409).json({ error: `Ticket #${req.params.number} isn't waiting for triage` });
    res.json({ ticket: toTriageTicket(ticket) });
  } catch (error) {
    next(error);
  }
};

const release = async (req, res, next) => {
  try {
    const ticket = await releaseTicket(Number(req.params.number), by(req));
    if (!ticket) return notFound(res, req.params.number);
    res.json({ ticket: toTriageTicket(ticket) });
  } catch (error) {
    next(error);
  }
};

const assess = async (req, res, next) => {
  try {
    const ticket = await recordAssessment(Number(req.params.number), req.body);
    if (!ticket) return notFound(res, req.params.number);
    await syncTicketTaskSafely(ticket);
    res.json({ ticket: toTriageTicket(ticket) });
  } catch (error) {
    next(error);
  }
};

const fix = async (req, res, next) => {
  try {
    const { issueUrl, branch, prUrl } = req.body;
    if (!issueUrl && !branch && !prUrl) return res.status(400).json({ error: 'Send issueUrl, branch or prUrl' });
    const ticket = await recordFix(Number(req.params.number), { issueUrl, branch, prUrl, by: by(req) });
    if (!ticket) return notFound(res, req.params.number);
    await syncTicketTaskSafely(ticket);
    res.json({ ticket: toTriageTicket(ticket) });
  } catch (error) {
    next(error);
  }
};

const close = async (req, res, next) => {
  try {
    const ticket = await closeTicket(Number(req.params.number), { status: req.body.status, by: by(req), note: req.body.note });
    if (!ticket) return notFound(res, req.params.number);
    await syncTicketTaskSafely(ticket);
    res.json({ ticket: toTriageTicket(ticket) });
  } catch (error) {
    next(error);
  }
};

module.exports = { listTickets, getTicket, claimNext, claimOne, release, assess, fix, close };
