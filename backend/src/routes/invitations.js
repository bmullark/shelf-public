const express = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const invitationController = require('../controllers/invitationController');

const router = express.Router();

// Signed-in user's pending coaching invitations. Declared before the public
// '/:token' route so 'pending' isn't treated as a token.
router.get('/pending', authenticate, invitationController.getPendingInvitations);

// Public preview — must stay unauthenticated so a not-yet-signed-up recipient can
// see who invited them. Defined before the authenticate guard below.
router.get('/:token', [
  param('token').isString().notEmpty(),
], validate, invitationController.getInvitation);

// Everything past this point requires auth
router.use(authenticate);

router.post('/', [
  body('type').isIn(['contact', 'group']).withMessage('Invalid invitation type'),
  body('groupId').optional().isMongoId().withMessage('Invalid group ID'),
  body('email').optional().trim().isEmail().withMessage('Invalid email'),
  body('phone').optional().trim(),
  body('channel').optional().isIn(['link', 'email', 'qr', 'in_app']),
], validate, invitationController.createInvitation);

router.post('/:token/accept', [
  param('token').isString().notEmpty(),
], validate, invitationController.acceptInvitation);

router.post('/:token/decline', [
  param('token').isString().notEmpty(),
], validate, invitationController.declineInvitation);

module.exports = router;
