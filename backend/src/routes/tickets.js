const express = require('express');
const { body, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/requireAdmin');
const validate = require('../middleware/validate');
const ticketController = require('../controllers/ticketController');
const { TICKET_SEVERITIES, TICKET_PLATFORMS, TICKET_STATUSES } = require('../config/tickets');

// Bug reports from the apps. See docs/features/bug-reports.md.
const router = express.Router();
router.use(authenticate);

const optionalText = (field, max) =>
  body(field).optional({ nullable: true }).isString().trim().isLength({ max }).withMessage(`${field} cannot exceed ${max} characters`);

router.post(
  '/',
  [
    body('title').isString().trim().isLength({ min: 3, max: 200 }).withMessage('Say in a few words what went wrong (3-200 characters)'),
    optionalText('description', 5000),
    optionalText('expected', 2000),
    body('severity').optional().isIn(TICKET_SEVERITIES).withMessage('Invalid severity'),
    body('context.platform').isIn(TICKET_PLATFORMS).withMessage('Invalid platform'),
    optionalText('context.appVersion', 50),
    optionalText('context.screen', 200),
    optionalText('context.device', 300),
  ],
  validate,
  ticketController.reportBug
);

router.get('/mine', ticketController.myTickets);

router.get(
  '/',
  requireAdmin,
  [query('status').optional().isIn(TICKET_STATUSES).withMessage('Invalid status')],
  validate,
  ticketController.listTickets
);

module.exports = router;
