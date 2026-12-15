# Production Server Setup

**Target:** Ubuntu 24.04 LTS (recommended). Tested on Hetzner and DigitalOcean.

---

## Current Production State

The production environment is already provisioned and live:

- **Host:** Hetzner VPS running Ubuntu (Node 20, PM2, Nginx).
- **Database:** MongoDB Atlas free tier — server's public IP is whitelisted; `MONGODB_URI` is set in `backend/.env` on the server.
- **Process management:** PM2 running `backend/ecosystem.config.js` (API + notifications cron).
- **Deploy script:** [`backend/deploy.sh`](../../backend/deploy.sh) — pulls `master`, installs deps, restarts PM2. Run from `/var/www/indy-kitty/backend` on the server.

The sections below remain as the reference guide for rebuilding the box from scratch (disaster recovery, second environment, etc.). For day-to-day releases see the [Deployment Checklist](checklist.md).

---

## 1. Provision the Server

Minimum spec: 1 vCPU, 1GB RAM, 20GB SSD. Hetzner CX21 (~€4/mo) is sufficient for early-stage traffic.

SSH in as root:
```bash
ssh root@<server-ip>
```

---

## 2. System Setup

```bash
apt update && apt upgrade -y

# Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs git nginx

# Verify
node --version    # v20.x.x
npm --version

# Process manager
npm install -g pm2
pm2 startup systemd   # run the command it prints
```

---

## 3. Configure MongoDB Atlas

See [Local Setup — MongoDB Atlas](local-setup.md#3-configure-mongodb-atlas). In production:
- Whitelist the server's public IP
- Use a strong, unique password
- Database name: `indykitty` (or match `MONGODB_URI`)

---

## 4. Deploy the Application

```bash
mkdir -p /var/www
cd /var/www
git clone <repo-url> indy-kitty
cd indy-kitty/backend

# Install backend dependencies only
npm install --production
```

---

## 5. Configure Environment

```bash
cp .env.example .env
nano .env
```

```env
PORT=5000
MONGODB_URI=mongodb+srv://...
JWT_SECRET=<long-random-string>
JWT_REFRESH_SECRET=<long-random-string>
CORS_ORIGIN=https://yourdomain.com
NODE_ENV=production
```

---

## 6. Start with PM2

`backend/ecosystem.config.js` defines both processes — the API and the hourly notification cron. Start everything from that file:

```bash
cd /var/www/indy-kitty/backend
pm2 start ecosystem.config.js
pm2 save
pm2 list
```

You should see two entries: `indy-kitty-backend` (online) and `shelf-notifications` (stopped between cron fires — that's normal with `autorestart: false`).

**Note:** PM2 cron uses the server's local timezone. If your users expect reminders at a specific wall-clock time, set the server timezone first:
```bash
timedatectl set-timezone America/New_York   # or your target zone
```

---

## 7. Configure Nginx

```bash
nano /etc/nginx/sites-available/indykitty
```

```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;

    # API
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_cache_bypass $http_upgrade;
    }

    # Web frontend (static build)
    location / {
        root /var/www/indy-kitty/frontend/build;
        try_files $uri $uri/ /index.html;
    }
}
```

```bash
ln -s /etc/nginx/sites-available/indykitty /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx
```

---

## 8. SSL with Let's Encrypt

```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d yourdomain.com -d www.yourdomain.com
# Certbot auto-renews via systemd timer
```

---

## 9. Build & Deploy Web Frontend

```bash
cd /var/www/indy-kitty/frontend
REACT_APP_API_URL=https://yourdomain.com npm run build
# Nginx serves /var/www/indy-kitty/frontend/build
```

---

## 10. Seed Production Data

```bash
cd /var/www/indy-kitty/backend
node src/scripts/seedItemTemplates.js
node src/scripts/seed-exercise-bank.js
```

---

## Deployment Update Process

Backend releases are handled by [`backend/deploy.sh`](../../backend/deploy.sh) on the server:

```bash
cd /var/www/indy-kitty/backend
./deploy.sh
```

The script runs `git pull origin master`, `npm install --production`, then `pm2 restart ecosystem.config.js --env production` and `pm2 save`.

For a web frontend release, rebuild after the backend deploy:

```bash
cd /var/www/indy-kitty/frontend
REACT_APP_API_URL=https://yourdomain.com npm run build
```

---

## Monitoring

```bash
pm2 logs indykitty-api          # Live logs
pm2 monit                       # Resource usage
journalctl -u nginx -f          # Nginx logs
```

---

## Related Documents

- [Deployment Checklist](checklist.md)
- [Local Setup](local-setup.md)
- [Push Notifications — PM2 cron](../features/notifications.md#scheduling-notifications)
