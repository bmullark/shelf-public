const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { NOTE_VISIBILITIES } = require('../models/Note');
const noteController = require('../controllers/noteController');

const router = express.Router();

router.use(authenticate);

const noteFields = (required) => [
  (required ? body('title') : body('title').optional())
    .isString().withMessage('Title is required')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ max: 120 }).withMessage('Title cannot exceed 120 characters'),
  body('body')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 5000 }).withMessage('Note cannot exceed 5000 characters'),
  body('visibility')
    .optional()
    .isIn(NOTE_VISIBILITIES).withMessage(`Visibility must be one of: ${NOTE_VISIBILITIES.join(', ')}`),
];

router.get('/', [
  query('list').optional().isMongoId().withMessage('Invalid list ID'),
  query('task').optional().isMongoId().withMessage('Invalid item ID'),
  query('workoutSession').optional().isMongoId().withMessage('Invalid workout session ID'),
], validate, noteController.getNotes);

router.post('/', [
  body('list').optional().isMongoId().withMessage('Invalid list ID'),
  body('task').optional().isMongoId().withMessage('Invalid item ID'),
  body('workoutSession').optional().isMongoId().withMessage('Invalid workout session ID'),
  body('clientRef').optional().isString().isLength({ min: 1, max: 100 }),
  ...noteFields(true),
], validate, noteController.createNote);

router.patch('/:id', [
  param('id').isMongoId().withMessage('Invalid note ID'),
  ...noteFields(false),
], validate, noteController.updateNote);

router.delete('/:id', [
  param('id').isMongoId().withMessage('Invalid note ID'),
], validate, noteController.deleteNote);

module.exports = router;
