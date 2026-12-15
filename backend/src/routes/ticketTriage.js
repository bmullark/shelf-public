const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { requireIntegrationScope } = require('../middleware/integrationAuth');
const triage = require('../controllers/ticketTriageController');
const { TICKET_STATUSES, TICKET_VERDICTS, TICKET_ASSESSORS } = require('../config/tickets');

// Mounted at /api/integrations/tickets. Integration token with tickets:triage.
const router = express.Router();
router.use(requireIntegrationScope('tickets:triage'));

const number = param('number').isInt({ min: 1 }).withMessage('Invalid ticket number');
const by = body('by').optional().isIn(TICKET_ASSESSORS).withMessage(`by must be one of ${TICKET_ASSESSORS.join(', ')}`);
const url = (field) => body(field).optional().isURL({ require_protocol: true, protocols: ['https'] }).withMessage(`${field} must be an https URL`);

router.get(
  '/',
  [
    query('status').optional().isIn(TICKET_STATUSES).withMessage('Invalid status'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be 1-50'),
  ],
  validate,
  triage.listTickets
);

router.post('/claim', [body('limit').optional().isInt({ min: 1, max: 10 }).withMessage('limit must be 1-10'), by], validate, triage.claimNext);

router.get('/:number', [number], validate, triage.getTicket);
router.post('/:number/claim', [number, by], validate, triage.claimOne);
router.post('/:number/release', [number, by], validate, triage.release);

router.put(
  '/:number/assessment',
  [
    number,
    body('verdict').isIn(TICKET_VERDICTS).withMessage(`verdict must be one of ${TICKET_VERDICTS.join(', ')}`),
    body('summary').isString().trim().isLength({ min: 1, max: 1000 }).withMessage('summary is required (≤1000 characters)'),
    body('reasoning').optional().isString().isLength({ max: 5000 }),
    body('suspectedArea').optional().isString().isLength({ max: 300 }),
    body('confidence').optional().isIn(['low', 'medium', 'high']),
    body('assessedBy').isIn(TICKET_ASSESSORS).withMessage(`assessedBy must be one of ${TICKET_ASSESSORS.join(', ')}`),
    body('model').optional().isString().isLength({ max: 100 }),
  ],
  validate,
  triage.assess
);

router.put(
  '/:number/fix',
  [number, url('issueUrl'), url('prUrl'), body('branch').optional().isString().isLength({ max: 200 }), by],
  validate,
  triage.fix
);

router.put(
  '/:number/status',
  [number, body('status').isIn(['fixed', 'closed']).withMessage('status must be fixed or closed'), body('note').optional().isString().isLength({ max: 1000 }), by],
  validate,
  triage.close
);

module.exports = router;
