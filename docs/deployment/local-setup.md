# Local Development Setup

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | 20.19.4+ (22 LTS recommended) | Repo pins 22 via `.nvmrc` (`nvm use`). Node 18 and below cannot boot the mobile `jest-expo` suite. |
| npm | 10.x | Ships with Node 20/22 |
| MongoDB | Atlas account | Or local mongod for dev |
| Expo CLI | Latest | `npm install -g expo-cli` |
| iOS Simulator | Xcode 15+ | Mac only |
| Android Emulator | Android Studio | Optional |

---

## 1. Clone & Install

```bash
git clone <repo-url> indy-kitty
cd indy-kitty

# Install all workspaces (mobile needs legacy peer deps flag)
npm install
npm install --workspace=mobile --legacy-peer-deps
```

---

## 2. Configure Backend

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
PORT=5000
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/indykitty
JWT_SECRET=<generate-a-long-random-string>
JWT_REFRESH_SECRET=<generate-another-long-random-string>
CORS_ORIGIN=http://localhost:3000
NODE_ENV=development
```

The server refuses to start if `JWT_SECRET` or `JWT_REFRESH_SECRET` is missing. With `NODE_ENV=production`, `MONGODB_URI` and `CORS_ORIGIN` are required too (see `backend/src/config/env.js`).

**Generating secrets:**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## 3. Configure MongoDB Atlas

1. Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com)
2. Create a database user with read/write permissions
3. In Network Access, allow your IP (or `0.0.0.0/0` for dev)
4. Copy the connection string into `MONGODB_URI` (replace `<password>` and set database name to `indykitty`)

---

## 4. Seed Initial Data

```bash
cd backend

# Seed 20 public item templates (exercises, chores, shopping)
node src/scripts/seedItemTemplates.js

# Exercise bank + three starter programmes for an existing account
node src/scripts/seed-exercise-bank.js you@example.com

# Showcase: three demo accounts that use every feature (see below)
SHOWCASE_PASSWORD='choose-one' node src/scripts/seedShowcase.js

# Personas: ~25 overlapping accounts (trainer, housemates, families, friends)
PERSONA_PASSWORD='choose-one' node src/scripts/seedPersonas.js
```

The persona seed is described in [development/personas.md](../development/personas.md).

### Showcase data (`seedShowcase.js`)

Creates three linked accounts on `example.com`, all with `SHOWCASE_PASSWORD`. It is
safe to re-run: it deletes the showcase accounts and everything they own, then
re-creates them with dates relative to today. No other account is touched.

| Account | Sign in on | What's there |
|---|---|---|
| `alex@example.com` | Mobile (and web) | **Today:** a plan with a done chore, the next coach session, project work in progress and lesson prep. **Lists:** To Do with deadlines, a "Night Bus" short-film project, a Guitar hobby (weekly target 2/3, a Thursday lesson as a recurring event with linked prep), a birthday-dinner event list, a shared household and groceries. **Training:** Jordan's programme ("From Jordan"), 5 completed sessions with logged sets, a check-in appointment in 3 days. **Notifications:** programme assigned, list shared. |
| `sam@example.com` | Mobile | Alex's partner: member of the "Our flat" household group with the shared chores and groceries lists. |
| `jordan@example.com` | Web `/clients` | Coach (subscription: trialing): exercise bank, a template programme, Alex as an active client with progress charts and an appointment, and Priya with a pending invite. |

The content (programme, exercises, people) is invented for the demo. Pure builders
live in `backend/src/scripts/showcase/data.js` (unit-tested); the writers are in
`showcase/coaching.js` and `showcase/life.js`.

---

## 5. Start Services

Open three terminals:

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# → http://localhost:5000
```

**Terminal 2 — Web frontend:**
```bash
npm run web
# → http://localhost:3000
```

**Terminal 3 — Mobile (optional):**
```bash
npm run mobile:start
# Scan QR code with Expo Go app, or press i for iOS simulator
```

---

## 6. Mobile API URL

In dev the app builds the API URL from the host Metro served the bundle from
(`mobile/src/utils/devApiUrl.ts`), so a physical device on the same Wi-Fi reaches
`http://<your Mac's LAN IP>:5000/api` automatically, even after the IP changes.

To point elsewhere (a tunnel, another machine), set an override in `mobile/.env.local`
and restart Expo with `--clear`:

```
EXPO_PUBLIC_API_URL=http://10.0.0.5:5000/api
```

A stale override wins over the automatic URL, so delete it when you no longer need it.
If the app loads forever with no backend logs, open `http://<LAN IP>:5000/api/health`
in the phone's browser to check it can reach the Mac.

---

## Health Check

```bash
curl http://localhost:5000/api/health
# → {"status":"ok","timestamp":"..."}
```

---

## Common Issues

| Problem | Fix |
|---|---|
| `EADDRINUSE` on port 5000 | `lsof -ti:5000 | xargs kill` |
| MongoDB connection timeout | Check Atlas IP allowlist and URI |
| Mobile can't reach API | Use LAN IP, not localhost |
| `npm install` fails on mobile workspace | Use `--legacy-peer-deps` flag |
| Expo QR code not loading | Ensure phone and dev machine on same WiFi |

---

## Related Documents

- [Server Setup](server-setup.md) — production deployment
- [Monorepo & Code Sharing](../architecture/monorepo.md)
