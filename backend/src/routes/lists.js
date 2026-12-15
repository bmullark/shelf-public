const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const listController = require('../controllers/listController');
const listLifecycleController = require('../controllers/listLifecycleController');
const listMemberController = require('../controllers/listMemberController');
const listActionController = require('../controllers/listActionController');
const guestListController = require('../controllers/guestListController');
const eventPeopleController = require('../controllers/eventPeopleController');
const subListController = require('../controllers/subListController');
const { LIST_TYPES, ATTENDANCE_STATUSES } = require('../config/listTypes');

// Lists that can be made inside another list (guest lists and workouts have their own flows).
const SUB_LIST_TYPES = LIST_TYPES.filter((t) => !['guests', 'workout', 'learning'].includes(t));

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Create a new list
router.post(
  '/',
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ max: 100 })
      .withMessage('Name cannot exceed 100 characters'),
    body('type')
      .optional()
      .isIn(LIST_TYPES)
      .withMessage('Invalid list type'),
    body('settings').optional().isObject().withMessage('Settings must be an object'),
    body('groupId').optional().isMongoId().withMessage('Invalid group ID'),
    body('deadline').optional({ nullable: true }).isISO8601().withMessage('Deadline must be ISO 8601'),
    body('endsAt').optional({ nullable: true }).isISO8601().withMessage('endsAt must be ISO 8601'),
    body('allDay').optional().isBoolean().withMessage('allDay must be a boolean'),
    body('description').optional({ nullable: true }).isString().isLength({ max: 1000 }).withMessage('Description cannot exceed 1000 characters'),
  ],
  validate,
  listController.createList
);

// Get all lists for current user
router.get(
  '/',
  [
    query('type')
      .optional()
      .isIn(LIST_TYPES)
      .withMessage('Invalid list type'),
    query('groupId').optional().isMongoId().withMessage('Invalid group ID'),
    query('archived').optional().isIn(['true', 'false']).withMessage('archived must be true or false'),
  ],
  validate,
  listController.getLists
);

// Weekly quota progress (must come before /:id so "quota-status" isn't read as a Mongo ID)
router.get('/quota-status', listActionController.getQuotaStatus);

// Get a single list with tasks
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid list ID')],
  validate,
  listController.getList
);

// Update a list
router.put(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid list ID'),
    body('name')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Name must be 1-100 characters'),
    body('settings').optional().isObject().withMessage('Settings must be an object'),
    body('groupId').optional({ nullable: true }).isMongoId().withMessage('Invalid group ID'),
    body('deadline').optional({ nullable: true }).isISO8601().withMessage('Deadline must be ISO 8601'),
    body('endsAt').optional({ nullable: true }).isISO8601().withMessage('endsAt must be ISO 8601'),
    body('allDay').optional().isBoolean().withMessage('allDay must be a boolean'),
    body('description').optional({ nullable: true }).isString().isLength({ max: 1000 }).withMessage('Description cannot exceed 1000 characters'),
  ],
  validate,
  listController.updateList
);

// Delete a list
router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid list ID')],
  validate,
  listLifecycleController.deleteList
);

// Archive / restore a list (soft-delete)
router.patch(
  '/:id/archive',
  [
    param('id').isMongoId().withMessage('Invalid list ID'),
    body('archived').optional().isBoolean().withMessage('archived must be a boolean'),
  ],
  validate,
  listLifecycleController.archiveList
);

// Give an event a guest list (a `guests` sub-list)
router.post(
  '/:id/guest-list',
  [param('id').isMongoId().withMessage('Invalid list ID')],
  validate,
  guestListController.createGuestList
);

// Integration tokens: let an outside system (e.g. an n8n workflow) write to this list
router.get(
  '/:id/integration-tokens',
  [param('id').isMongoId().withMessage('Invalid list ID')],
  validate,
  guestListController.listTokens
);

router.post(
  '/:id/integration-tokens',
  [
    param('id').isMongoId().withMessage('Invalid list ID'),
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
  ],
  validate,
  guestListController.createToken
);

router.delete(
  '/:id/integration-tokens/:tokenId',
  [
    param('id').isMongoId().withMessage('Invalid list ID'),
    param('tokenId').isMongoId().withMessage('Invalid token ID'),
  ],
  validate,
  guestListController.revokeToken
);

// Add a member to the list
router.post(
  '/:id/members',
  [
    param('id').isMongoId().withMessage('Invalid list ID'),
    body('userId').isMongoId().withMessage('Invalid user ID'),
  ],
  validate,
  listMemberController.addMember
);

// Remove a member from the list
router.delete(
  '/:id/members/:memberId',
  [
    param('id').isMongoId().withMessage('Invalid list ID'),
    param('memberId').isMongoId().withMessage('Invalid member ID'),
  ],
  validate,
  listMemberController.removeMember
);

// Event people: invite (by person or group), remove, make admin, reply
router.post(
  '/:id/people',
  [
    param('id').isMongoId().withMessage('Invalid list ID'),
    body('userIds').optional().isArray({ max: 200 }).withMessage('userIds must be an array'),
    body('userIds.*').isMongoId().withMessage('Invalid user ID'),
    body('groupId').optional().isMongoId().withMessage('Invalid group ID'),
    body().custom((b) => (b.userIds && b.userIds.length > 0) || b.groupId).withMessage('Give userIds or a groupId'),
  ],
  validate,
  eventPeopleController.addPeople
);

router.delete(
  '/:id/people/:userId',
  [
    param('id').isMongoId().withMessage('Invalid list ID'),
    param('userId').isMongoId().withMessage('Invalid user ID'),
  ],
  validate,
  eventPeopleController.removePerson
);

router.put(
  '/:id/people/:userId/admin',
  [
    param('id').isMongoId().withMessage('Invalid list ID'),
    param('userId').isMongoId().withMessage('Invalid user ID'),
    body('admin').isBoolean().withMessage('admin must be a boolean'),
  ],
  validate,
  eventPeopleController.setAdmin
);

router.put(
  '/:id/attendance',
  [
    param('id').isMongoId().withMessage('Invalid list ID'),
    body('status').isIn(ATTENDANCE_STATUSES.filter((s) => s !== 'invited')).withMessage('Invalid status'),
  ],
  validate,
  eventPeopleController.respond
);

// A list inside another list (shared with the parent's people, or private to you)
router.post(
  '/:id/sub-lists',
  [
    param('id').isMongoId().withMessage('Invalid list ID'),
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
    body('type').optional().isIn(SUB_LIST_TYPES).withMessage('Invalid list type'),
    body('isPrivate').optional().isBoolean().withMessage('isPrivate must be a boolean'),
    body('deadline').optional({ nullable: true }).isISO8601().withMessage('Deadline must be ISO 8601'),
    body('endsAt').optional({ nullable: true }).isISO8601().withMessage('endsAt must be ISO 8601'),
    body('allDay').optional().isBoolean().withMessage('allDay must be a boolean'),
    body('description').optional({ nullable: true }).isString().isLength({ max: 1000 }).withMessage('Description cannot exceed 1000 characters'),
  ],
  validate,
  subListController.createSubList
);

// Reset messages list (uncheck all)
router.post(
  '/:id/reset',
  [param('id').isMongoId().withMessage('Invalid list ID')],
  validate,
  listActionController.resetList
);

// Pin/unpin list to home screen
router.post(
  '/:id/pin',
  [param('id').isMongoId().withMessage('Invalid list ID')],
  validate,
  listActionController.pinList
);

module.exports = router;
