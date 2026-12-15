const express = require('express');
const { body, param, query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const notificationController = require('../controllers/notificationController');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get all notifications
router.get(
  '/',
  [
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
    query('skip').optional().isInt({ min: 0 }).withMessage('Skip must be a non-negative integer'),
    query('unreadOnly').optional().isBoolean().withMessage('unreadOnly must be a boolean'),
  ],
  validate,
  notificationController.getNotifications
);

// Get unread count
router.get('/unread-count', notificationController.getUnreadCount);

// Mark notification as read
router.put(
  '/:notificationId/read',
  [param('notificationId').isMongoId().withMessage('Invalid notification ID')],
  validate,
  notificationController.markAsRead
);

// Mark all notifications as read
router.put('/read-all', notificationController.markAllAsRead);

// Delete notification
router.delete(
  '/:notificationId',
  [param('notificationId').isMongoId().withMessage('Invalid notification ID')],
  validate,
  notificationController.deleteNotification
);

// Accept group invitation
router.post(
  '/:notificationId/accept-invitation',
  [param('notificationId').isMongoId().withMessage('Invalid notification ID')],
  validate,
  notificationController.acceptGroupInvitation
);

// Decline group invitation
router.post(
  '/:notificationId/decline-invitation',
  [param('notificationId').isMongoId().withMessage('Invalid notification ID')],
  validate,
  notificationController.declineGroupInvitation
);

// Accept list invitation
router.post(
  '/:notificationId/accept-list-invitation',
  [param('notificationId').isMongoId().withMessage('Invalid notification ID')],
  validate,
  notificationController.acceptListInvitation
);

// Decline list invitation
router.post(
  '/:notificationId/decline-list-invitation',
  [param('notificationId').isMongoId().withMessage('Invalid notification ID')],
  validate,
  notificationController.declineListInvitation
);

// Accept contact invitation
router.post(
  '/:notificationId/accept-contact-invitation',
  [param('notificationId').isMongoId().withMessage('Invalid notification ID')],
  validate,
  notificationController.acceptContactInvitation
);

// Decline contact invitation
router.post(
  '/:notificationId/decline-contact-invitation',
  [param('notificationId').isMongoId().withMessage('Invalid notification ID')],
  validate,
  notificationController.declineContactInvitation
);

// Push notification token management
router.post(
  '/push-token',
  [
    body('token').trim().notEmpty().withMessage('Token is required'),
    body('platform').isIn(['ios', 'android', 'web']).withMessage('Platform must be ios, android, or web'),
  ],
  validate,
  notificationController.registerPushToken
);

router.delete(
  '/push-token',
  [body('token').trim().notEmpty().withMessage('Token is required')],
  validate,
  notificationController.unregisterPushToken
);

// Notification preferences
router.get('/preferences', notificationController.getPreferences);

router.put(
  '/preferences',
  [body('preferences').isObject().withMessage('Preferences must be an object')],
  validate,
  notificationController.updatePreferences
);

module.exports = router;
