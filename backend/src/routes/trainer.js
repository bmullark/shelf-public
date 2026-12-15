const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const clients = require('../controllers/trainerClientController');
const programmes = require('../controllers/trainerProgrammeController');
const appointments = require('../controllers/appointmentController');
const invites = require('../controllers/trainerInviteController');

const router = express.Router();
router.use(authenticate);

const clientId = param('clientId').isMongoId().withMessage('Invalid client ID');
const profileRules = [
  body('email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid email'),
  body('status').optional().isIn(['invited', 'active', 'archived']).withMessage('Invalid status'),
  body('billing.rate').optional({ values: 'null' }).isInt({ min: 0 }).withMessage('Rate must be a whole number of cents'),
  body('billing.sessionsRemaining').optional({ values: 'null' }).isInt({ min: 0 }),
];

router.get('/clients', clients.listClients);
router.post('/clients', [body('name').trim().notEmpty().withMessage('Name is required'), ...profileRules], validate, clients.createClient);
router.get('/clients/:clientId', [clientId], validate, clients.getClient);
router.patch('/clients/:clientId', [clientId, ...profileRules], validate, clients.updateClient);
router.delete('/clients/:clientId', [clientId], validate, clients.archiveClient);
router.post('/clients/:clientId/invite', [clientId], validate, invites.resendInvite);
router.delete('/clients/:clientId/invite', [clientId], validate, invites.revokeInvite);

router.post(
  '/clients/:clientId/programmes',
  [clientId, body('programmeId').isMongoId().withMessage('Invalid programme ID')],
  validate,
  programmes.assignProgramme
);
router.patch(
  '/clients/:clientId/programmes/:listId',
  [
    clientId,
    param('listId').isMongoId().withMessage('Invalid programme ID'),
    body('status').isIn(['current', 'past']).withMessage("status must be 'current' or 'past'"),
  ],
  validate,
  programmes.setProgrammeStatus
);
router.get(
  '/clients/:clientId/sessions/:sessionId',
  [clientId, param('sessionId').isMongoId().withMessage('Invalid session ID')],
  validate,
  programmes.getClientSession
);
router.get(
  '/clients/:clientId/progress',
  [clientId, query('weeks').optional().isInt({ min: 1, max: 52 })],
  validate,
  programmes.getClientProgress
);

router.get('/clients/:clientId/appointments', [clientId], validate, appointments.listAppointments);
router.post(
  '/clients/:clientId/appointments',
  [
    clientId,
    body('startTime').isISO8601().withMessage('startTime must be an ISO 8601 date'),
    body('durationMinutes').optional().isInt({ min: 5, max: 600 }),
    body('kind').optional().isIn(['session', 'assessment', 'check_in', 'consultation']),
    body('title').optional().isString().isLength({ max: 200 }),
    body('location').optional().isString().isLength({ max: 200 }),
    body('notes').optional().isString().isLength({ max: 2000 }),
  ],
  validate,
  appointments.createAppointment
);
router.delete(
  '/appointments/:taskId',
  [param('taskId').isMongoId().withMessage('Invalid appointment ID')],
  validate,
  appointments.deleteAppointment
);

module.exports = router;
