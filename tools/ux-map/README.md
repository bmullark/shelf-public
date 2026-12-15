# ux-map

Generates the [UX map](../../docs/ux/README.md) from the code.

```bash
npm run ux-map              # rewrite docs/ux/screen-map.md and docs/ux/ux-map.json
npm run ux-map -- --check   # exit 1 if they're stale or a screen has no purpose
npm run test:tools          # unit tests for the path matching and api.ts parsing
```

| File | Does |
|---|---|
| `lib/api.js` | Parses RTK endpoints in `packages/shared/src/api.ts` and Express routes under `backend/src/app.js`, then pairs them |
| `lib/graph.js` | Scans source files: imports, RTK hooks, navigation calls, visible labels |
| `lib/platforms.js` | Finds web routes (`App.tsx`) and mobile screens (the navigators) |
| `lib/build.js` | Builds the model: per-screen links, loads and actions, reachability, dead files, unused endpoints |
| `lib/render.js` | Writes the markdown |
| `capture-web.js` | Optional: screenshots every web route |

## Retaking screenshots

The screenshots use demo data only. Never point this at production.

1. **Start a throwaway MongoDB** on a spare port. Any `mongod` works; the
   `mongodb-memory-server` cache has one at `~/.cache/mongodb-binaries`.
2. **Seed it**, from `backend/`, with your own `MONGODB_URI`, JWT secrets and
   `SHOWCASE_PASSWORD`:

   ```bash
   node src/scripts/seedShowcase.js
   node src/scripts/setAdmin.js alex@example.com true
   PERSONA_PASSWORD=… node src/scripts/seedPersonas.js   # groups and the circle
   ```

   Set `MONGODB_URI` and the JWT secrets on the command line: `backend/.env` may point at a
   real database, and dotenv never overrides variables you've already set.

3. **Run the backend** with `PORT=5055` and `CORS_ORIGIN=http://localhost:3055`.
4. **Run the web app:**
   `PORT=3055 BROWSER=none REACT_APP_API_URL=http://localhost:5055/api npm run web`.
5. **Capture:**
   `npm i --no-save playwright-core && SHOWCASE_PASSWORD=… CHROME=<path to Chrome> node tools/ux-map/capture-web.js`.
   The images go to `./ux-screenshots/web` (gitignored), with a `manifest.json` listing each
   shot's route and any page errors or failed API calls. Shots use the Violet preset; set
   `UX_THEME=<preset id>` for another.

6. **Mobile:** boot a simulator with a debug build (`npx expo run:ios --no-bundler`), then start a
   second Metro for the capture and run it:

   ```bash
   cd mobile && EXPO_PUBLIC_API_URL=http://localhost:5055/api npx expo start --port 8082 --dev-client --clear
   SHOWCASE_PASSWORD=… node tools/ux-map/capture-mobile.js
   ```

   The script signs in by writing the app's AsyncStorage (it backs up the simulator's own and puts
   it back), opens every screen through the debug-only `exp+shelf://dev/<Screen>` links
   (`mobile/src/navigation/devLinking.ts`), and saves once two frames in a row match, so shots
   aren't of spinners. Images and a `manifest.json` go to `./ux-screenshots/mobile`.

   In dev bundles Expo merges `mobile/.env*` files *over* shell variables. If `mobile/.env` sets
   `EXPO_PUBLIC_API_URL`, put the demo URL in a temporary `mobile/.env.development.local`
   (gitignored; it wins the merge) and delete it afterwards.
