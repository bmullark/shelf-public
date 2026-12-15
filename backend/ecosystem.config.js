module.exports = {
  apps: [
    {
      name: 'indy-kitty-backend',
      script: 'src/index.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true,
    },
    {
      name: 'shelf-notifications',
      script: 'src/scripts/sendScheduledNotifications.js',
      cron_restart: '0 * * * *',
      autorestart: false,
      watch: false,
      error_file: './logs/notifications-err.log',
      out_file: './logs/notifications-out.log',
      time: true,
    },
  ],
};
