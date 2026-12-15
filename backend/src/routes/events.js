const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const eventController = require('../controllers/eventController');

const router = express.Router();

router.use(authenticate);

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;
const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;

const eventBody = (required) => [
  (required ? body('title') : body('title').optional())
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
  body('description').optional().trim().isLength({ max: 2000 }),
  body('list').optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage('Invalid list ID'),
  (required ? body('eventSchedule') : body('eventSchedule').optional())
    .isObject().withMessage('eventSchedule must be an object'),
];

router.get(
  '/occurrences',
  [
    query('from').isISO8601().withMessage('from must be an ISO 8601 date'),
    query('to').isISO8601().withMessage('to must be an ISO 8601 date'),
  ],
  validate,
  eventController.listOccurrences
);

router.get('/', eventController.listEvents);

router.post('/', eventBody(true), validate, eventController.createEvent);

router.get('/:id', [param('id').isMongoId()], validate, eventController.getEvent);

router.put('/:id', [param('id').isMongoId(), ...eventBody(false)], validate, eventController.updateEvent);

router.put(
  '/:id/occurrences/:date',
  [
    param('id').isMongoId(),
    param('date').matches(DATE_KEY).withMessage('date must be YYYY-MM-DD'),
    body('status').isIn(['scheduled', 'cancelled', 'moved']).withMessage('Invalid status'),
    body('newDate').optional().matches(DATE_KEY).withMessage('newDate must be YYYY-MM-DD'),
    body('newStartTime').optional().matches(HH_MM).withMessage('newStartTime must be HH:mm'),
  ],
  validate,
  eventController.setOccurrence
);

router.put(
  '/:id/linked-tasks',
  [
    param('id').isMongoId(),
    body('taskId').isMongoId().withMessage('Invalid task ID'),
    body('linked').optional().isBoolean(),
  ],
  validate,
  eventController.setLinkedTask
);

router.post(
  '/:id/linked-tasks',
  [
    param('id').isMongoId(),
    body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 200 }),
    body('effort').optional({ nullable: true }).isInt({ min: 1 }),
  ],
  validate,
  eventController.createLinkedTask
);

module.exports = router;
