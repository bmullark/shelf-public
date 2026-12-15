const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const {
  searchTemplates,
  getTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  getPopularTemplates,
  getTemplatesByCategory,
} = require('../controllers/itemTemplateController');

// All routes require authentication
router.use(authenticate);

// Search templates
router.get('/search', searchTemplates);

// Get popular templates
router.get('/popular', getPopularTemplates);

// Get templates by category
router.get('/by-category', getTemplatesByCategory);

// Get single template
router.get('/:id', getTemplate);

// Create template
router.post('/', createTemplate);

// Update template
router.put('/:id', updateTemplate);

// Delete template
router.delete('/:id', deleteTemplate);

module.exports = router;
