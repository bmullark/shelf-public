const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const groupController = require('../controllers/groupController');
const ledger = require('../controllers/ledgerController');
const { getGroupSchedule } = require('../controllers/groupScheduleController');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Validation rules
const createGroupValidation = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
  body('users')
    .optional()
    .isArray().withMessage('Users must be an array'),
  body('users.*')
    .optional()
    .isMongoId().withMessage('Invalid user ID'),
  body('type').optional().isIn(['household', 'family', 'friends', 'organisation']).withMessage('Invalid group type'),
];

const updateGroupValidation = [
  param('id').isMongoId().withMessage('Invalid group ID'),
  body('name')
    .optional()
    .trim()
    .notEmpty().withMessage('Name cannot be empty')
    .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
  body('users')
    .optional()
    .isArray().withMessage('Users must be an array'),
  body('admins')
    .optional()
    .isArray().withMessage('Admins must be an array'),
  body('type').optional().isIn(['household', 'family', 'friends', 'organisation']).withMessage('Invalid group type'),
  body('defaultCurrency').optional().isISO4217().withMessage('Currency must be a 3-letter ISO code'),
];

// Routes
router.post('/', createGroupValidation, validate, groupController.createGroup);

router.get('/', groupController.getGroups);

router.get('/:id', [
  param('id').isMongoId().withMessage('Invalid group ID'),
], validate, groupController.getGroup);

router.put('/:id', updateGroupValidation, validate, groupController.updateGroup);

router.delete('/:id', [
  param('id').isMongoId().withMessage('Invalid group ID'),
], validate, groupController.deleteGroup);

// Add user to group
router.post('/:id/users', [
  param('id').isMongoId().withMessage('Invalid group ID'),
  body('userId').isMongoId().withMessage('Invalid user ID'),
], validate, groupController.addUserToGroup);

// Remove user from group
router.delete('/:id/users/:userId', [
  param('id').isMongoId().withMessage('Invalid group ID'),
  param('userId').isMongoId().withMessage('Invalid user ID'),
], validate, groupController.removeUserFromGroup);

// Get lists belonging to a group
router.get('/:id/lists', [
  param('id').isMongoId().withMessage('Invalid group ID'),
], validate, groupController.getGroupLists);

// Cost-splitting ledger (docs/features/invitations.md, Track B)
const groupId = param('id').isMongoId().withMessage('Invalid group ID');
const cents = (field) => body(field).isInt({ min: 1 }).withMessage('Amount must be a positive whole number of cents').toInt();

// Who's doing what across the group's lists (family lens).
router.get(
  '/:id/schedule',
  [groupId, query('from').isISO8601().withMessage('from must be an ISO 8601 date'), query('to').isISO8601().withMessage('to must be an ISO 8601 date')],
  validate,
  getGroupSchedule
);

router.get('/:id/balances', [groupId], validate, ledger.getBalances);
router.get('/:id/expenses', [groupId], validate, ledger.getExpenses);
router.post('/:id/expenses', [
  groupId,
  body('description').trim().notEmpty().withMessage('Description is required').isLength({ max: 140 }),
  cents('amount'),
  body('paidBy').optional().isMongoId().withMessage('Invalid payer'),
  body('splitType').optional().isIn(['equal', 'exact']).withMessage('Split must be equal or exact'),
  body('participants').isArray({ min: 1 }).withMessage('Choose who shares this expense'),
  body('category').optional().trim().isLength({ max: 40 }),
  body('date').optional().isISO8601().withMessage('Invalid date'),
], validate, ledger.createExpense);
router.delete('/:id/expenses/:expenseId', [
  groupId,
  param('expenseId').isMongoId().withMessage('Invalid expense ID'),
], validate, ledger.voidExpense);
router.get('/:id/settlements', [groupId], validate, ledger.getSettlements);
router.post('/:id/settlements', [
  groupId,
  body('from').optional().isMongoId().withMessage('Invalid payer'),
  body('to').isMongoId().withMessage('Choose who was paid'),
  cents('amount'),
  body('method').optional().trim().isLength({ max: 40 }),
  body('date').optional().isISO8601().withMessage('Invalid date'),
], validate, ledger.createSettlement);

module.exports = router;
