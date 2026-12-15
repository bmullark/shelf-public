/**
 * Cron job script to send scheduled notifications
 *
 * This script should be run hourly to check for users who need reminders
 *
 * Setup with cron:
 * 0 * * * * node /path/to/backend/src/scripts/sendScheduledNotifications.js
 */

const mongoose = require('mongoose');
const config = require('../config');
const User = require('../models/User');
const {
  sendDailyPlanReminder,
  sendWeeklyPlanReminder,
  sendWeekendPlanReminder,
} = require('../utils/notificationService');
const { sendCircleRecaps } = require('../utils/circleRecap');

// Connect to database
mongoose.connect(config.mongoUri, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

async function sendScheduledNotifications() {
  const now = new Date();
  const currentHour = now.getHours();
  const currentDay = now.getDay(); // 0 = Sunday, 1 = Monday, etc.

  console.log(`Running scheduled notifications check at ${now.toISOString()}`);
  console.log(`Current hour: ${currentHour}, Current day: ${currentDay}`);

  try {
    // Daily plan reminders
    await sendDailyPlanReminders(currentHour);

    // Circle recap, Sunday evening alongside the weekly plan reminder
    if (currentDay === 0 && currentHour === 20) {
      const sent = await sendCircleRecaps(now);
      console.log(`Sent ${sent} circle recap(s)`);
    }

    // Weekly plan reminders
    if (shouldSendWeeklyReminder(currentDay, currentHour)) {
      await sendWeeklyPlanReminders(currentDay, currentHour);
    }

    // Weekend plan reminders
    if (shouldSendWeekendReminder(currentDay, currentHour)) {
      await sendWeekendPlanReminders();
    }

    console.log('Scheduled notifications sent successfully');
  } catch (error) {
    console.error('Error sending scheduled notifications:', error);
  } finally {
    await mongoose.connection.close();
    process.exit(0);
  }
}

/**
 * Send daily plan reminders
 */
async function sendDailyPlanReminders(currentHour) {
  // Morning reminders at 7 AM
  if (currentHour === 7) {
    const users = await User.find({
      'notificationPreferences.dailyPlanReminder.enabled': true,
      'notificationPreferences.dailyPlanReminder.time': 'morning',
    });

    console.log(`Sending morning daily plan reminders to ${users.length} users`);

    for (const user of users) {
      try {
        await sendDailyPlanReminder(user._id, 'morning');
      } catch (error) {
        console.error(`Error sending morning reminder to user ${user._id}:`, error);
      }
    }
  }

  // Evening reminders at 8 PM (20:00)
  if (currentHour === 20) {
    const users = await User.find({
      'notificationPreferences.dailyPlanReminder.enabled': true,
      'notificationPreferences.dailyPlanReminder.time': 'evening',
    });

    console.log(`Sending evening daily plan reminders to ${users.length} users`);

    for (const user of users) {
      try {
        await sendDailyPlanReminder(user._id, 'evening');
      } catch (error) {
        console.error(`Error sending evening reminder to user ${user._id}:`, error);
      }
    }
  }
}

/**
 * Check if weekly reminder should be sent
 */
function shouldSendWeeklyReminder(currentDay, currentHour) {
  // Sunday evening (day 0, hour 20)
  if (currentDay === 0 && currentHour === 20) {
    return 'sunday_evening';
  }
  // Monday morning (day 1, hour 7)
  if (currentDay === 1 && currentHour === 7) {
    return 'monday_morning';
  }
  return false;
}

/**
 * Send weekly plan reminders
 */
async function sendWeeklyPlanReminders(currentDay, currentHour) {
  const time = currentHour === 20 ? 'sunday_evening' : 'monday_morning';

  const users = await User.find({
    'notificationPreferences.weeklyPlanReminder.enabled': true,
    'notificationPreferences.weeklyPlanReminder.time': time,
  });

  console.log(`Sending weekly plan reminders (${time}) to ${users.length} users`);

  for (const user of users) {
    try {
      await sendWeeklyPlanReminder(user._id, time);
    } catch (error) {
      console.error(`Error sending weekly reminder to user ${user._id}:`, error);
    }
  }
}

/**
 * Check if weekend reminder should be sent
 */
function shouldSendWeekendReminder(currentDay, currentHour) {
  // Friday evening (day 5, hour 18)
  return currentDay === 5 && currentHour === 18;
}

/**
 * Send weekend plan reminders
 */
async function sendWeekendPlanReminders() {
  const users = await User.find({
    'notificationPreferences.weekendPlanReminder.enabled': true,
  });

  console.log(`Sending weekend plan reminders to ${users.length} users`);

  for (const user of users) {
    try {
      await sendWeekendPlanReminder(user._id);
    } catch (error) {
      console.error(`Error sending weekend reminder to user ${user._id}:`, error);
    }
  }
}

// Run the script
sendScheduledNotifications();
