const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const weeklyPlanController = require('../controllers/weeklyPlanController');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get this week's plan
router.get('/', weeklyPlanController.getThisWeekPlan);

// Get items for a specific day of the week (must be before /:date to avoid matching "day" as a date)
router.get(
  '/day',
  [query('date').optional().isISO8601().withMessage('Date must be in ISO 8601 format')],
  validate,
  weeklyPlanController.getItemsForDay
);

// Get plan by date (will find the week containing that date)
router.get(
  '/by-date',
  [query('date').optional().isISO8601().withMessage('Date must be in ISO 8601 format')],
  validate,
  weeklyPlanController.getPlanByDate
);

// Add a task to the weekly plan
router.post(
  '/items',
  [
    body('taskId').isMongoId().withMessage('Invalid task ID'),
    body('estimatedDay')
      .optional({ nullable: true })
      .isInt({ min: 0, max: 6 })
      .withMessage('estimatedDay must be between 0 and 6'),
    body('date').optional().isISO8601().withMessage('Date must be in ISO 8601 format'),
  ],
  validate,
  weeklyPlanController.addTaskToPlan
);

// Remove a task from the weekly plan
router.delete(
  '/items',
  [body('taskId').isMongoId().withMessage('Invalid task ID')],
  validate,
  weeklyPlanController.removeTaskFromPlan
);

// Update item status
router.put(
  '/items/status',
  [
    body('taskId').isMongoId().withMessage('Invalid task ID'),
    body('status')
      .isIn(['planned', 'in_progress', 'completed', 'skipped'])
      .withMessage('Invalid status'),
  ],
  validate,
  weeklyPlanController.updateItemStatus
);

// Update item estimated day
router.put(
  '/items/estimated-day',
  [
    body('taskId').isMongoId().withMessage('Invalid task ID'),
    body('estimatedDay')
      .isInt({ min: 0, max: 6 })
      .withMessage('estimatedDay must be between 0 and 6'),
  ],
  validate,
  weeklyPlanController.updateItemEstimatedDay
);

// Reorder items
router.put(
  '/reorder',
  [
    body('orderedTaskIds')
      .isArray()
      .withMessage('orderedTaskIds must be an array'),
    body('orderedTaskIds.*').isMongoId().withMessage('Invalid task ID'),
  ],
  validate,
  weeklyPlanController.reorderItems
);

// Replace the week's intentions
router.put(
  '/intentions',
  [
    body('intentions').isArray().withMessage('intentions must be an array'),
    body('intentions.*.list').optional().isMongoId().withMessage('Invalid list ID'),
    body('intentions.*.task').optional().isMongoId().withMessage('Invalid task ID'),
    body('intentions.*.label').optional().isString(),
    body('intentions.*.targetCount')
      .optional()
      .isInt({ min: 0, max: 21 })
      .withMessage('targetCount must be between 0 and 21'),
    body('date').optional().isISO8601().withMessage('Date must be in ISO 8601 format'),
  ],
  validate,
  weeklyPlanController.setIntentions
);

// Merge the week's capacity/context
router.put(
  '/capacity',
  [
    body('capacity').isObject().withMessage('capacity must be an object'),
    body('capacity.energy').optional().isIn(['low', 'medium', 'high']),
    body('capacity.away').optional().isBoolean(),
    body('capacity.focus').optional().isArray(),
    body('capacity.sundayMode').optional().isIn(['prep', 'rest', 'social']),
    body('capacity.notes').optional().isString(),
    body('date').optional().isISO8601().withMessage('Date must be in ISO 8601 format'),
  ],
  validate,
  weeklyPlanController.setCapacity
);

// Add a loose focus list for the week
router.post(
  '/focus-lists',
  [
    body('listId').isMongoId().withMessage('Invalid list ID'),
    body('date').optional().isISO8601().withMessage('Date must be in ISO 8601 format'),
  ],
  validate,
  weeklyPlanController.addFocusList
);

// Remove a loose focus list for the week
router.delete(
  '/focus-lists/:listId',
  [param('listId').isMongoId().withMessage('Invalid list ID')],
  validate,
  weeklyPlanController.removeFocusList
);

// Confirm the weekly plan
router.post('/confirm', weeklyPlanController.confirmPlan);

module.exports = router;
