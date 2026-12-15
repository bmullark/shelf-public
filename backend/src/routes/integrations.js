const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { requireIntegrationScope } = require('../middleware/integrationAuth');
const { syncGuests } = require('../controllers/guestListController');
const { RSVP_STATUSES } = require('../config/rsvp');
const { MAX_GUESTS_PER_REQUEST } = require('../utils/guestSync');

// Machine-to-machine API. Authenticated with integration tokens, not user
// sessions. See docs/features/guest-lists.md.
const router = express.Router();

router.use('/tickets', require('./ticketTriage'));

const optionalText = (field, max) =>
  body(field).optional({ nullable: true }).isString().withMessage(`${field} must be a string`).isLength({ max }).withMessage(`${field} cannot exceed ${max} characters`);

router.put(
  '/guests',
  requireIntegrationScope('guests:write'),
  [
    body('guests').isArray({ min: 1, max: MAX_GUESTS_PER_REQUEST }).withMessage(`guests must be an array of 1-${MAX_GUESTS_PER_REQUEST} rows`),
    body('guests.*.externalId').isString().trim().notEmpty().withMessage('externalId is required').isLength({ max: 200 }),
    body('guests.*.name').isString().trim().notEmpty().withMessage('name is required').isLength({ max: 200 }),
    body('guests.*.status').isIn(RSVP_STATUSES).withMessage(`status must be one of ${RSVP_STATUSES.join(', ')}`),
    body('guests.*.dayAfter').optional({ nullable: true }).isBoolean({ strict: true }).withMessage('dayAfter must be a boolean'),
    optionalText('guests.*.party', 200),
    optionalText('guests.*.dietary', 500),
    optionalText('guests.*.note', 2000),
    body('guests.*.respondedAt').optional({ nullable: true }).isISO8601().withMessage('respondedAt must be ISO 8601'),
  ],
  validate,
  syncGuests
);

module.exports = router;
