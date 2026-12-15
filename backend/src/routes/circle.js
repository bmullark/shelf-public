const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { SHARE_DETAILS, SHARE_SUBJECTS } = require('../models/CircleShare');
const circleController = require('../controllers/circleController');

const router = express.Router();

router.use(authenticate);

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;
const dateQuery = query('date').optional().matches(DATE).withMessage('Date must be YYYY-MM-DD');
const detail = body('detail').optional().isIn(SHARE_DETAILS).withMessage(`Detail must be one of: ${SHARE_DETAILS.join(', ')}`);

router.get('/', [dateQuery], validate, circleController.getCircle);

router.post('/shares', [
  body('audience.group').optional().isMongoId().withMessage('Invalid group ID'),
  body('audience.user').optional().isMongoId().withMessage('Invalid user ID'),
  body('subject').optional().isIn(SHARE_SUBJECTS).withMessage(`Subject must be one of: ${SHARE_SUBJECTS.join(', ')}`),
  body('list').optional({ values: 'null' }).isMongoId().withMessage('Invalid list ID'),
  body('celebrate').optional().isBoolean(),
  detail,
], validate, circleController.createShare);

router.patch('/shares/:id', [
  param('id').isMongoId().withMessage('Invalid share ID'),
  detail,
  body('celebrate').optional().isBoolean(),
  body('pausedUntil').optional({ values: 'null' }).isISO8601().withMessage('pausedUntil must be a date'),
], validate, circleController.updateShare);

router.delete('/shares/:id', [
  param('id').isMongoId().withMessage('Invalid share ID'),
], validate, circleController.deleteShare);

router.post('/follows/:id/:action', [
  param('id').isMongoId().withMessage('Invalid invitation ID'),
  param('action').isIn(['accept', 'decline', 'mute']).withMessage('Action must be accept, decline or mute'),
], validate, circleController.setFollowStatus);

router.get('/people/:userId/day', [
  param('userId').isMongoId().withMessage('Invalid user ID'),
  dateQuery,
], validate, circleController.getPersonDay);

router.patch('/preferences', [
  body('receive.cheers').optional().isBoolean(),
  body('receive.planNotes').optional().isBoolean(),
  body('receive.nudges').optional().isBoolean(),
  body('receive.celebrations').optional().isBoolean(),
  body('weeklyRecap').optional().isBoolean(),
  body('quietHours.start').optional().matches(HH_MM).withMessage('Quiet hours use HH:MM'),
  body('quietHours.end').optional().matches(HH_MM).withMessage('Quiet hours use HH:MM'),
  body('timezone').optional().isString().isLength({ min: 1, max: 64 }),
  body('pausedUntil').optional({ values: 'null' }).isISO8601().withMessage('pausedUntil must be a date'),
], validate, circleController.updatePreferences);

module.exports = router;
