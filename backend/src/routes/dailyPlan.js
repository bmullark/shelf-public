const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const dailyPlanController = require('../controllers/dailyPlanController');
const planSuggestionController = require('../controllers/planSuggestionController');
const planTaskController = require('../controllers/planTaskController');
const rolloverController = require('../controllers/rolloverController');
const rolloverActionController = require('../controllers/rolloverActionController');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get today's plan
router.get('/', dailyPlanController.getTodayPlan);

// Get suggested tasks for today (must be before /:date to avoid matching "suggestions" as a date)
router.get('/suggestions', planSuggestionController.getSuggestions);

// Lead-time run-up prompts for dated lists (before /:date, same reason)
router.get('/run-up', planSuggestionController.getRunUpPrompts);

// Search tasks and lists (must be before /:date to avoid matching "search" as a date)
router.get(
  '/search',
  [query('query').notEmpty().withMessage('Query is required')],
  validate,
  planTaskController.searchTasksAndLists
);

// Rollover: items from yesterday + missed recurring + past deadline
router.get('/rollover', rolloverController.getRollover);

// Action a rollover item: complete | today | tomorrow | next_week
router.post(
  '/rollover/:taskId',
  [
    param('taskId').isMongoId().withMessage('Invalid task ID'),
    body('action')
      .isIn(['complete', 'today', 'tomorrow', 'next_week'])
      .withMessage('Action must be complete, today, tomorrow, or next_week'),
  ],
  validate,
  rolloverActionController.rolloverAction
);

// Dismiss/snooze a rollover item for ~7 days
router.delete(
  '/rollover/:taskId',
  [param('taskId').isMongoId().withMessage('Invalid task ID')],
  validate,
  rolloverActionController.dismissRolloverItem
);

// Get plan for a specific date
router.get(
  '/:date',
  [
    param('date')
      .isISO8601()
      .withMessage('Date must be in ISO 8601 format (YYYY-MM-DD)'),
  ],
  validate,
  dailyPlanController.getPlanByDate
);

// Auto-populate plan with scheduled tasks
router.post(
  '/auto-populate',
  [body('date').optional().isISO8601().withMessage('Date must be in ISO 8601 format')],
  validate,
  dailyPlanController.autoPopulate
);

// Add a task to the plan
router.post(
  '/items',
  [
    body('taskId').isMongoId().withMessage('Invalid task ID'),
    body('date').optional().isISO8601().withMessage('Date must be in ISO 8601 format'),
  ],
  validate,
  dailyPlanController.addTaskToPlan
);

// Remove a task from the plan
router.delete(
  '/items/:taskId',
  [
    param('taskId').isMongoId().withMessage('Invalid task ID'),
    query('date').optional().isISO8601().withMessage('Date must be in ISO 8601 format'),
  ],
  validate,
  dailyPlanController.removeTaskFromPlan
);

// Update item status
router.put(
  '/items/:taskId',
  [
    param('taskId').isMongoId().withMessage('Invalid task ID'),
    body('status')
      .isIn(['planned', 'in_progress', 'completed', 'skipped'])
      .withMessage('Invalid status'),
    body('notes').optional().isString().withMessage('Notes must be a string'),
    body('metadata').optional().isObject().withMessage('Metadata must be an object'),
    body('date').optional().isISO8601().withMessage('Date must be in ISO 8601 format'),
  ],
  validate,
  dailyPlanController.updateItemStatus
);

// Reorder items
router.put(
  '/reorder',
  [
    body('orderedTaskIds')
      .isArray()
      .withMessage('orderedTaskIds must be an array'),
    body('orderedTaskIds.*').isMongoId().withMessage('Invalid task ID'),
    body('date').optional().isISO8601().withMessage('Date must be in ISO 8601 format'),
  ],
  validate,
  dailyPlanController.reorderItems
);

// Add all tasks from a list to the plan
router.post(
  '/add-list',
  [
    body('listId').isMongoId().withMessage('Invalid list ID'),
    body('date').optional().isISO8601().withMessage('Date must be in ISO 8601 format'),
  ],
  validate,
  planTaskController.addListToPlan
);

// Confirm the plan
router.post(
  '/confirm',
  [body('date').optional().isISO8601().withMessage('Date must be in ISO 8601 format')],
  validate,
  dailyPlanController.confirmPlan
);

// Push task deadline
router.post(
  '/tasks/:taskId/push',
  [
    param('taskId').isMongoId().withMessage('Invalid task ID'),
    body('action').isIn(['tomorrow', 'next_week']).withMessage('Action must be tomorrow or next_week'),
  ],
  validate,
  planTaskController.pushTaskDeadline
);

// Close task
router.post(
  '/tasks/:taskId/close',
  [param('taskId').isMongoId().withMessage('Invalid task ID')],
  validate,
  planTaskController.closeTask
);

module.exports = router;
