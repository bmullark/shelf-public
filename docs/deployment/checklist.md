# Deployment Checklist

Use this checklist for every production release.

---

## Pre-Deploy

- [ ] All feature branches merged to `master`
- [ ] `npm run type-check` passes with zero errors
- [ ] `npm run lint` passes with zero new warnings
- [ ] Unit tests pass: `npm test` (where configured)
- [ ] `.env` values confirmed correct (no dev URLs or secrets in `.env.production`)
- [ ] New environment variables documented in `.env.example`
- [ ] Database migrations identified and queued

---

## Backend

- [ ] SSH into server: `ssh root@<server-ip>`
- [ ] Run deploy script: `cd /var/www/indy-kitty/backend && ./deploy.sh` (pulls `master`, installs deps, restarts PM2 — see [server-setup.md](server-setup.md#deployment-update-process))
- [ ] Run any new migrations: `node src/migrations/<file>.js`
- [ ] Confirm process is running: `pm2 list`
- [ ] Health check: `curl https://yourdomain.com/api/health`

---

## Frontend (Web)

- [ ] Build: `cd frontend && REACT_APP_API_URL=https://yourdomain.com npm run build`
- [ ] Nginx reload if config changed: `nginx -t && systemctl reload nginx`
- [ ] Smoke test: open `https://yourdomain.com` in browser, login, create a task

---

## Mobile

- [ ] Update `API_URL` in `mobile/src/config/env.ts` if server URL changed
- [ ] Test on iOS simulator: `npm run mobile:ios`
- [ ] Test on Android emulator: `npm run mobile:android`
- [ ] If publishing to app stores: `eas build` (Expo Application Services)

---

## Post-Deploy

- [ ] Monitor logs for 10 minutes: `pm2 logs indykitty-api`
- [ ] Confirm MongoDB Atlas no connection errors
- [ ] Test critical paths:
  - [ ] Register / Login
  - [ ] Create task
  - [ ] Create list and add members
  - [ ] Complete a task
  - [ ] Daily plan loads
- [ ] Notify team of successful deployment

---

## Rollback

If a release is faulty:

```bash
cd /var/www/indy-kitty
git log --oneline -5          # find previous commit
git checkout <commit-hash>    # pin to previous version
cd backend && npm install --production
pm2 restart indykitty-api
```

To rebuild the frontend at the previous version:
```bash
cd frontend
REACT_APP_API_URL=https://yourdomain.com npm run build
```

---

## Related Documents

- [Server Setup](server-setup.md)
- [Local Setup](local-setup.md)
