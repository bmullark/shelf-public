const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const completionController = require('../controllers/completionController');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Complete a task
router.post(
  '/tasks/:taskId',
  [
    param('taskId').isMongoId().withMessage('Invalid task ID'),
    body('notes').optional().isString().withMessage('Notes must be a string'),
    body('metadata').optional().isObject().withMessage('Metadata must be an object'),
    body('skipped').optional().isBoolean().withMessage('Skipped must be a boolean'),
  ],
  validate,
  completionController.completeTask
);

// Get completion history for a task
router.get(
  '/tasks/:taskId',
  [
    param('taskId').isMongoId().withMessage('Invalid task ID'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100'),
    query('offset').optional().isInt({ min: 0 }).withMessage('Offset must be non-negative'),
  ],
  validate,
  completionController.getTaskHistory
);

// Get task stats
router.get(
  '/tasks/:taskId/stats',
  [param('taskId').isMongoId().withMessage('Invalid task ID')],
  validate,
  completionController.getTaskStats
);

// Get user's completion history
router.get(
  '/history',
  [
    query('startDate').optional().isISO8601().withMessage('Invalid start date'),
    query('endDate').optional().isISO8601().withMessage('Invalid end date'),
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1-100'),
    query('offset').optional().isInt({ min: 0 }).withMessage('Offset must be non-negative'),
  ],
  validate,
  completionController.getUserHistory
);

// Get user stats summary
router.get(
  '/stats',
  [
    query('period')
      .optional()
      .isIn(['day', 'week', 'month', 'year'])
      .withMessage('Period must be day, week, month, or year'),
  ],
  validate,
  completionController.getUserStats
);

module.exports = router;
