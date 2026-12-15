const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const taskController = require('../controllers/taskController');
const taskUpdateController = require('../controllers/taskUpdateController');
const taskLifecycleController = require('../controllers/taskLifecycleController');
const taskTemplateController = require('../controllers/taskTemplateController');
const taskAssignmentController = require('../controllers/taskAssignmentController');
const choreSuggestionController = require('../controllers/choreSuggestionController');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Canonical recurrence patterns (mirrors Task.recurrence enum).
const RECURRENCE_VALUES = [
  'daily',
  'every-other-day',
  'weekly',
  'bi-weekly',
  'monthly',
  'quarterly',
  'bi-annually',
  'annually',
  null,
];

// Validation rules
const createTaskValidation = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Description cannot exceed 2000 characters'),
  body('type')
    .optional()
    .isMongoId().withMessage('Invalid type ID'),
  body('assignees')
    .optional()
    .isArray().withMessage('Assignees must be an array'),
  body('assignees.*')
    .optional()
    .isMongoId().withMessage('Invalid assignee ID'),
  body('group')
    .optional()
    .isMongoId().withMessage('Invalid group ID'),
  body('state')
    .optional()
    .isIn(['todo', 'in_progress', 'done']).withMessage('Invalid state'),
  body('boardPinned')
    .optional()
    .isBoolean().withMessage('boardPinned must be true or false'),
  body('hiddenFromCircle')
    .optional()
    .isBoolean().withMessage('hiddenFromCircle must be true or false'),
  body('recurring')
    .optional()
    .isIn(['daily', 'weekly', 'monthly', null]).withMessage('Invalid recurring value'),
  body('recurrence')
    .optional({ nullable: true })
    .isIn(RECURRENCE_VALUES).withMessage('Invalid recurrence value'),
  body('parent')
    .optional()
    .isMongoId().withMessage('Invalid parent task ID'),
  body('list')
    .optional()
    .isMongoId().withMessage('Invalid list ID'),
  body('subList')
    .optional({ nullable: true })
    .isMongoId().withMessage('Invalid sub-list ID'),
  body('priority')
    .optional({ nullable: true })
    .isInt({ min: 1, max: 5 }).withMessage('Priority must be between 1 and 5'),
  body('effort')
    .optional({ nullable: true })
    .isInt({ min: 0 }).withMessage('Effort must be a non-negative number of minutes'),
  body('rotation')
    .optional({ nullable: true })
    .isObject().withMessage('Invalid rota'),
  body('rotation.members')
    .if((value, { req }) => req.body.rotation)
    .isArray({ min: 2 }).withMessage('A rota needs at least two people'),
  body('rotation.members.*')
    .optional()
    .isMongoId().withMessage('Invalid rota member'),
  body('rotation.turn')
    .optional()
    .isInt({ min: 0 }).withMessage('Invalid rota turn'),
  body('checkOf')
    .optional({ nullable: true })
    .isMongoId().withMessage('Invalid task to check'),
  body('items')
    .optional()
    .isArray().withMessage('Items must be an array')
    .custom((value) => {
      if (value && value.length > 0) {
        return value.every((item) => typeof item === 'string' || typeof item === 'object');
      }
      return true;
    }).withMessage('Invalid item data'),
];

const updateTaskValidation = [
  param('id').isMongoId().withMessage('Invalid task ID'),
  body('title')
    .optional()
    .trim()
    .notEmpty().withMessage('Title cannot be empty')
    .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Description cannot exceed 2000 characters'),
  body('type')
    .optional()
    .isMongoId().withMessage('Invalid type ID'),
  body('assignees')
    .optional()
    .isArray().withMessage('Assignees must be an array'),
  body('group')
    .optional()
    .isMongoId().withMessage('Invalid group ID'),
  body('state')
    .optional()
    .isIn(['todo', 'in_progress', 'done']).withMessage('Invalid state'),
  body('boardPinned')
    .optional()
    .isBoolean().withMessage('boardPinned must be true or false'),
  body('hiddenFromCircle')
    .optional()
    .isBoolean().withMessage('hiddenFromCircle must be true or false'),
  body('recurring')
    .optional()
    .isIn(['daily', 'weekly', 'monthly', null]).withMessage('Invalid recurring value'),
  body('recurrence')
    .optional({ nullable: true })
    .isIn(RECURRENCE_VALUES).withMessage('Invalid recurrence value'),
  body('parent')
    .optional({ nullable: true })
    .isMongoId().withMessage('Invalid parent task ID'),
  body('list')
    .optional()
    .isMongoId().withMessage('Invalid list ID'),
  body('subList')
    .optional({ nullable: true })
    .isMongoId().withMessage('Invalid sub-list ID'),
  body('priority')
    .optional({ nullable: true })
    .isInt({ min: 1, max: 5 }).withMessage('Priority must be between 1 and 5'),
  body('effort')
    .optional({ nullable: true })
    .isInt({ min: 0 }).withMessage('Effort must be a non-negative number of minutes'),
  body('rotation')
    .optional({ nullable: true })
    .isObject().withMessage('Invalid rota'),
  body('rotation.members')
    .if((value, { req }) => req.body.rotation)
    .isArray({ min: 2 }).withMessage('A rota needs at least two people'),
  body('rotation.members.*')
    .optional()
    .isMongoId().withMessage('Invalid rota member'),
  body('rotation.turn')
    .optional()
    .isInt({ min: 0 }).withMessage('Invalid rota turn'),
  body('checkOf')
    .optional({ nullable: true })
    .isMongoId().withMessage('Invalid task to check'),
];

// Routes
router.post('/', createTaskValidation, validate, taskController.createTask);

// Assignment accept/decline (must come before /:id)
router.put('/:id/accept-assignment', [param('id').isMongoId()], validate, taskAssignmentController.acceptAssignment);
router.put('/:id/decline-assignment', [param('id').isMongoId()], validate, taskAssignmentController.declineAssignment);

router.get('/', [
  query('state')
    .optional()
    .isIn(['todo', 'in-progress', 'done']).withMessage('Invalid state filter'),
  query('type')
    .optional()
    .isMongoId().withMessage('Invalid type filter'),
  query('archived')
    .optional()
    .isIn(['true', 'false']).withMessage('archived must be true or false'),
], validate, taskController.getTasks);

router.get('/:id', [
  param('id').isMongoId().withMessage('Invalid task ID'),
], validate, taskController.getTask);

router.put('/:id', updateTaskValidation, validate, taskUpdateController.updateTask);

router.delete('/:id', [
  param('id').isMongoId().withMessage('Invalid task ID'),
], validate, taskLifecycleController.deleteTask);

// Archive / restore a task (soft-delete), e.g. a workout session
router.patch('/:id/archive', [
  param('id').isMongoId().withMessage('Invalid task ID'),
  body('archived').optional().isBoolean().withMessage('archived must be a boolean'),
], validate, taskLifecycleController.archiveTask);

// Chore suggestion (must come before /:id)
router.get('/chore-suggestion', choreSuggestionController.getChoreSuggestions);

// Exercise template routes (must come before :itemTypeName wildcard)
router.get('/templates/exercises', taskTemplateController.getExercises);
router.post('/templates/exercises', taskTemplateController.createExercise);

// Get item templates by type name
router.get('/templates/:itemTypeName', taskTemplateController.getItemTemplates);

module.exports = router;
