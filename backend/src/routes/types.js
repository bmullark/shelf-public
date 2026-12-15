const express = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const typeController = require('../controllers/typeController');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Validation rules
const typeValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ max: 50 }).withMessage('Name cannot exceed 50 characters'),
  body('format')
    .notEmpty().withMessage('Format is required')
    .isIn(['checkbox', 'timed-event', 'counter', 'text']).withMessage('Invalid format'),
];

// Routes
router.get('/', typeController.getTypes);

router.get('/:id', [
  param('id').isMongoId().withMessage('Invalid type ID'),
], validate, typeController.getType);

router.post('/', typeValidation, validate, typeController.createType);

router.put('/:id', [
  param('id').isMongoId().withMessage('Invalid type ID'),
  body('name')
    .optional()
    .trim()
    .notEmpty().withMessage('Name cannot be empty')
    .isLength({ max: 50 }).withMessage('Name cannot exceed 50 characters'),
  body('format')
    .optional()
    .isIn(['checkbox', 'timed-event', 'counter', 'text']).withMessage('Invalid format'),
], validate, typeController.updateType);

router.delete('/:id', [
  param('id').isMongoId().withMessage('Invalid type ID'),
], validate, typeController.deleteType);

module.exports = router;
