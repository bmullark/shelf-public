const express = require('express');
const { query } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validate');
const calendarController = require('../controllers/calendarController');

const router = express.Router();

router.use(authenticate);

// Range read of dated Lists + dated Tasks for the calendar view.
router.get(
  '/',
  [
    query('from').isISO8601().withMessage('from must be an ISO 8601 date'),
    query('to').isISO8601().withMessage('to must be an ISO 8601 date'),
  ],
  validate,
  calendarController.getCalendar
);

module.exports = router;
