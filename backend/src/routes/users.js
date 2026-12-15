const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const userController = require('../controllers/userController');
const { ONBOARDING_USE_CASES } = require('../utils/onboarding');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get current user profile
router.get('/me', userController.getProfile);

// Update current user profile
router.put('/me', [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 }).withMessage('Name must be 1-100 characters'),
  body('phone')
    .optional()
    .trim(),
  body('onboarding.completed').optional().isBoolean(),
  body('onboarding.useCases').optional().isArray(),
  body('onboarding.useCases.*').optional().isIn(ONBOARDING_USE_CASES),
], validate, userController.updateProfile);

// Search users by email
router.get('/search', [
  query('email').notEmpty().withMessage('Email query required'),
], validate, userController.searchUsers);

// Get contacts
router.get('/contacts', userController.getContacts);

// Send a contact request by email (must come before /:userId so it isn't shadowed)
router.post('/contacts/invite', [
  body('email').trim().isEmail().withMessage('Valid email is required'),
], validate, userController.inviteContactByEmail);

// Discover which of the caller's hashed phone-book contacts are on Shelf
router.post('/discover', [
  body('emailHashes').optional().isArray().withMessage('emailHashes must be an array'),
  body('phoneHashes').optional().isArray().withMessage('phoneHashes must be an array'),
], validate, userController.discoverContacts);

// Send a contact request (creates a contact_invitation notification)
router.post('/contacts/:userId', [
  param('userId').isMongoId().withMessage('Invalid user ID'),
], validate, userController.requestContact);

// Remove contact
router.delete('/contacts/:userId', [
  param('userId').isMongoId().withMessage('Invalid user ID'),
], validate, userController.removeContact);

// Get pinned lists
router.get('/pinned-lists', userController.getPinnedLists);

// Pin a list
router.post('/pinned-lists/:groupId', [
  param('groupId').isMongoId().withMessage('Invalid list ID'),
], validate, userController.pinList);

// Unpin a list
router.delete('/pinned-lists/:groupId', [
  param('groupId').isMongoId().withMessage('Invalid list ID'),
], validate, userController.unpinList);

module.exports = router;
