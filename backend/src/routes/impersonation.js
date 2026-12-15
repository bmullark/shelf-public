const express = require('express');
const { param } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { requireAdminOrImpersonating } = require('../middleware/requireAdmin');
const impersonation = require('../controllers/impersonationController');

// Admin "view as persona" (docs/development/personas.md#impersonation)
const router = express.Router();
router.use(authenticate, requireAdminOrImpersonating);

router.get('/personas', impersonation.listPersonas);
router.post('/personas/:userId', [param('userId').isMongoId().withMessage('Invalid user ID')], validate, impersonation.impersonate);

module.exports = router;
