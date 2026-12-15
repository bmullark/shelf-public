const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const config = require('./config');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const taskRoutes = require('./routes/tasks');
const groupRoutes = require('./routes/groups');
const listRoutes = require('./routes/lists');
const dailyPlanRoutes = require('./routes/dailyPlan');
const weeklyPlanRoutes = require('./routes/weeklyPlan');
const completionRoutes = require('./routes/completions');
const typeRoutes = require('./routes/types');
const noteRoutes = require('./routes/notes');
const homeRoutes = require('./routes/home');
const listTemplateRoutes = require('./routes/listTemplates');
const itemTemplateRoutes = require('./routes/itemTemplates');
const workoutRoutes = require('./routes/workouts');
const notificationRoutes = require('./routes/notifications');
const calendarRoutes = require('./routes/calendar');
const eventRoutes = require('./routes/events');
const invitationRoutes = require('./routes/invitations');
const trainerRoutes = require('./routes/trainer');
const adminRoutes = require('./routes/admin');
const impersonationRoutes = require('./routes/impersonation');
const programmeRoutes = require('./routes/programmes');
const integrationRoutes = require('./routes/integrations');
const ticketRoutes = require('./routes/tickets');
const circleRoutes = require('./routes/circle');
const encouragementRoutes = require('./routes/encouragements');

const app = express();

// Middleware
app.use(helmet());
app.use(cors({
  origin: config.corsOrigin,
  credentials: true,
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/lists', listRoutes);
app.use('/api/daily-plan', dailyPlanRoutes);
app.use('/api/weekly-plan', weeklyPlanRoutes);
app.use('/api/completions', completionRoutes);
app.use('/api/types', typeRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/home', homeRoutes);
app.use('/api/list-templates', listTemplateRoutes);
app.use('/api/item-templates', itemTemplateRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/invitations', invitationRoutes);
app.use('/api/trainer', trainerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/impersonation', impersonationRoutes);
app.use('/api/programmes', programmeRoutes);
app.use('/api/integrations', integrationRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/circle', circleRoutes);
app.use('/api/encouragements', encouragementRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

module.exports = app;
