const express = require('express');
const { authenticate } = require('../middleware/auth');
const homeController = require('../controllers/homeController');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Get home page data
router.get('/', homeController.getHomeData);

module.exports = router;
