const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { ENCOURAGEMENT_KINDS, CHEER_EMOJIS, NUDGE_TEMPLATES } = require('../models/Encouragement');
const encouragementController = require('../controllers/encouragementController');

const router = express.Router();

router.use(authenticate);

const DATE = /^\d{4}-\d{2}-\d{2}$/;

router.get('/', [
  query('day').matches(DATE).withMessage('Day must be YYYY-MM-DD'),
], validate, encouragementController.getEncouragements);

router.post('/', [
  body('to').isMongoId().withMessage('Invalid recipient'),
  body('kind').isIn(ENCOURAGEMENT_KINDS).withMessage(`Kind must be one of: ${ENCOURAGEMENT_KINDS.join(', ')}`),
  body('day').if(body('kind').not().equals('nudge')).matches(DATE).withMessage('Day must be YYYY-MM-DD'),
  body('task').optional().isMongoId().withMessage('Invalid item ID'),
  body('moment').optional().isMongoId().withMessage('Invalid moment ID'),
  body('emoji').if(body('kind').equals('cheer')).isIn(CHEER_EMOJIS).withMessage('Pick a cheer'),
  body('template').if(body('kind').equals('nudge')).isIn(NUDGE_TEMPLATES).withMessage('Pick a nudge'),
  body('text').optional().isString().trim().isLength({ max: 280 }).withMessage('Keep it under 280 characters'),
], validate, encouragementController.sendEncouragement);

router.patch('/:id/seen', [
  param('id').isMongoId().withMessage('Invalid ID'),
], validate, encouragementController.markSeen);

module.exports = router;
