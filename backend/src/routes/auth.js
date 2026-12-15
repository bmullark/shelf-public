const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const authController = require('../controllers/authController');

const router = express.Router();

// Validation rules
const registerValidation = [
  // A coach upgrade of an existing account sends no name; a new account still needs one.
  body('name')
    .if((value, { req }) => req.body.role !== 'coach' || value !== undefined)
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('phone')
    .optional()
    .trim(),
  body('clientType')
    .optional()
    .isIn(['mobile', 'web']).withMessage('clientType must be mobile or web'),
  body('inviteToken')
    .optional()
    .isString(),
  body('role')
    .optional()
    .isIn(['member', 'coach']).withMessage("role must be 'member' or 'coach'"),
];

const loginValidation = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Invalid email format')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required'),
  body('clientType')
    .optional()
    .isIn(['mobile', 'web']).withMessage('clientType must be mobile or web'),
];

const refreshValidation = [
  body('refreshToken')
    .notEmpty().withMessage('Refresh token is required'),
];

// Routes
router.post('/register', registerValidation, validate, authController.register);
router.post('/login', loginValidation, validate, authController.login);
router.post('/refresh', refreshValidation, validate, authController.refresh);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.me);

module.exports = router;
