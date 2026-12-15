const mongoose = require('mongoose');
const config = require('./config');
const { assertRequiredEnv } = require('./config/env');

assertRequiredEnv();

const connectDB = require('./config/database');
const app = require('./app');

const SHUTDOWN_TIMEOUT_MS = 10000;

const start = async () => {
  await connectDB();

  const server = app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

start();
