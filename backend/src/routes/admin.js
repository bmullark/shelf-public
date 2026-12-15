const express = require('express');
const { param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/requireAdmin');
const admin = require('../controllers/adminController');

const router = express.Router();
router.use(authenticate, requireAdmin);

const userId = param('userId').isMongoId().withMessage('Invalid user ID');

router.get('/users', [query('page').optional().isInt({ min: 1 }), query('search').optional().isString()], validate, admin.listUsers);
router.get('/users/:userId', [userId], validate, admin.getUser);
router.patch('/users/:userId', [userId], validate, admin.updateUser);

module.exports = router;
