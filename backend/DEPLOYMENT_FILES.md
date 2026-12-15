# Deployment Files Overview

This document explains all the deployment-related files created for hosting the backend.

## Files Created

### 1. `.env.production.example`
Template for production environment variables.

**What to do:**
- Copy to `.env` on your server
- Fill in your MongoDB Atlas connection string
- Generate JWT secrets
- Update CORS_ORIGIN with your frontend URL

### 2. `ecosystem.config.js`
PM2 process manager configuration.

**What it does:**
- Defines how PM2 should run your app
- Sets up logging
- Configures auto-restart on crashes
- Sets memory limits

**Usage:**
```bash
pm2 start ecosystem.config.js --env production
```

### 3. `nginx.conf.example`
Nginx reverse proxy configuration.

**What to do:**
- Copy to `/etc/nginx/sites-available/indy-kitty-api` on server
- Replace `yourdomain.com` with your actual domain or IP
- Uncomment SSL section after getting certificate

### 4. `deploy.sh`
Automated deployment script for updates.

**What it does:**
- Pulls latest code from git
- Installs dependencies
- Restarts the app with PM2

**Usage:**
```bash
./deploy.sh
```

### 5. `test-connection.js`
MongoDB connection tester.

**What it does:**
- Tests if your MongoDB Atlas connection string works
- Useful for debugging connection issues

**Usage:**
```bash
npm run test:connection
```

### 6. `.gitignore`
Prevents sensitive files from being committed.

**What it ignores:**
- `.env` files (sensitive data)
- `node_modules/` (dependencies)
- `logs/` (log files)
- Other temporary files

## Step-by-Step Usage

### First Time Setup

1. **On your local machine:**
   ```bash
   # Push code to GitHub
   cd path/to/indy-kitty
   git add .
   git commit -m "Add deployment configuration"
   git push origin master
   ```

2. **On your droplet:**
   ```bash
   # Follow QUICK_DEPLOY.md or DEPLOYMENT.md
   ```

### For Updates

1. **On your local machine:**
   ```bash
   # Make changes and push
   git add .
   git commit -m "Your changes"
   git push origin master
   ```

2. **On your droplet:**
   ```bash
   cd /var/www/indy-kitty/backend
   ./deploy.sh
   ```

## Environment Variables Required

### Development (.env)
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/todoapp
JWT_SECRET=dev-secret
JWT_REFRESH_SECRET=dev-refresh-secret
CORS_ORIGIN=http://localhost:3000
```

### Production (.env on server)
```env
PORT=5000
NODE_ENV=production
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/indykitty
JWT_SECRET=<strong-random-secret>
JWT_REFRESH_SECRET=<strong-random-secret>
CORS_ORIGIN=https://yourdomain.com
```

## Testing Before Deployment

### Test MongoDB Connection
```bash
# Add your MongoDB Atlas URI to .env first
npm run test:connection
```

### Test Locally
```bash
npm run dev
# Visit http://localhost:5000/api/health
```

## Common Issues and Solutions

### "MONGODB_URI not found"
- Make sure `.env` file exists
- Check file has proper format (no extra spaces)
- File should be in `backend/` directory

### "Connection timeout"
- Check MongoDB Atlas IP whitelist
- Verify username/password in connection string
- Ensure cluster is running

### "Port already in use"
- Check if app is already running: `pm2 status`
- Stop it: `pm2 stop indy-kitty-backend`
- Or change PORT in `.env`

### "Module not found"
- Run: `npm install --production`
- Check you're in the `backend/` directory

## Security Checklist

Before going to production:

- [ ] Generated strong JWT secrets (not "dev-secret")
- [ ] `.env` file permissions set to 600: `chmod 600 .env`
- [ ] MongoDB Atlas IP whitelist configured
- [ ] CORS_ORIGIN set to your actual frontend URL
- [ ] Firewall enabled on droplet
- [ ] SSL certificate installed (if using domain)
- [ ] `.env` is in `.gitignore` (already done)

## File Locations on Server

```
/var/www/indy-kitty/backend/
├── .env                    # Your environment variables (CREATE THIS)
├── ecosystem.config.js     # PM2 config
├── deploy.sh              # Deployment script
├── test-connection.js     # Connection tester
├── logs/                  # PM2 logs (auto-created)
│   ├── err.log
│   ├── out.log
│   └── combined.log
└── src/                   # Your application code
    └── index.js

/etc/nginx/sites-available/
└── indy-kitty-api         # Nginx config (CREATE THIS)
```

## Quick Reference

| Task | Command |
|------|---------|
| Start app | `pm2 start ecosystem.config.js --env production` |
| Stop app | `pm2 stop indy-kitty-backend` |
| Restart app | `pm2 restart indy-kitty-backend` |
| View logs | `pm2 logs indy-kitty-backend` |
| Check status | `pm2 status` |
| Deploy updates | `./deploy.sh` |
| Test DB connection | `npm run test:connection` |
| View Nginx logs | `tail -f /var/log/nginx/error.log` |

## Support

- **Detailed guide:** See [DEPLOYMENT.md](../DEPLOYMENT.md)
- **Quick start:** See [QUICK_DEPLOY.md](../QUICK_DEPLOY.md)
- **PM2 docs:** https://pm2.keymetrics.io/docs/usage/quick-start/
- **Nginx docs:** https://nginx.org/en/docs/
