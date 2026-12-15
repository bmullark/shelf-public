const express = require('express');
const { body, param } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const listTemplateController = require('../controllers/listTemplateController');

const router = express.Router();

// Get all available templates (public - no auth required for browsing)
router.get('/', listTemplateController.getTemplates);

// Get specific template configuration
router.get('/:type', listTemplateController.getTemplateByType);

// Create list from template (requires auth)
router.post(
  '/create',
  authenticate,
  [
    body('templateType')
      .notEmpty()
      .withMessage('Template type is required'),
    body('name')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Name must be between 1 and 100 characters'),
    body('sharedWith')
      .optional()
      .isArray()
      .withMessage('sharedWith must be an array'),
    body('sharedWith.*')
      .optional()
      .isMongoId()
      .withMessage('Invalid user ID in sharedWith'),
    body('rooms')
      .optional()
      .isObject()
      .withMessage('rooms must be an object'),
    body('selectedTasks')
      .isArray({ min: 1 })
      .withMessage('At least one task must be selected'),
    body('selectedTasks.*')
      .isString()
      .withMessage('Task keys must be strings'),
    body('taskCustomizations')
      .optional()
      .isObject()
      .withMessage('taskCustomizations must be an object'),
    body('customRooms')
      .optional()
      .isArray()
      .withMessage('customRooms must be an array'),
  ],
  validate,
  listTemplateController.createFromTemplate
);

module.exports = router;
