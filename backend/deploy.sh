#!/bin/bash

# Deployment script for Shelf Backend
# Run this on your Digital Ocean droplet

set -e  # Exit on error

echo "🚀 Starting deployment..."

# Pull latest code
echo "📦 Pulling latest code from git..."
git pull origin master

# Install dependencies
echo "📚 Installing dependencies..."
npm install --production

# Create logs directory if it doesn't exist
mkdir -p logs

# Restart the application with PM2
echo "♻️  Restarting application..."
pm2 restart ecosystem.config.js --env production

# Save PM2 process list
pm2 save

echo "✅ Deployment complete!"
echo "📊 Check status with: pm2 status"
echo "📝 View logs with: pm2 logs indy-kitty-backend"
