// Screenshots the mobile app in the booted iOS simulator against a local backend seeded with
// seedShowcase.js and seedPersonas.js. Needs a debug build (`npx expo run:ios`) and a Metro
// started with EXPO_PUBLIC_API_URL pointing at that backend. See tools/ux-map/README.md.
//
// It signs in by writing the app's AsyncStorage, then opens each screen through the debug-only
// `exp+shelf://dev/<Screen>` links (mobile/src/navigation/devLinking.ts). The simulator's own
// AsyncStorage is backed up first and put back at the end.
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const API = process.env.UX_API || 'http://localhost:5055/api';
const METRO = process.env.UX_METRO || 'http://localhost:8082';
const BUNDLE = process.env.UX_BUNDLE_ID || 'com.indykitty.app';
const OUT = process.env.UX_OUT || path.join(process.cwd(), 'ux-screenshots', 'mobile');
const PASS = process.env.SHOWCASE_PASSWORD;
const PERSONA_PASS = process.env.PERSONA_PASSWORD || PASS;
const THEME = process.env.UX_THEME || 'violet';
const SCHEME = 'exp+shelf://';
fs.mkdirSync(OUT, { recursive: true });

const simctl = (...args) => execFileSync('xcrun', ['simctl', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const storageDir = () => path.join(simctl('get_app_container', 'booted', BUNDLE, 'data'), 'Library', 'Application Support', BUNDLE, 'RCTAsyncLocalStorage_V1');
const BACKUP = path.join(OUT, '.storage-backup');

/** RCTAsyncLocalStorage: a manifest of keys; a null value means "read the file named md5(key)". */
function writeStorage(entries) {
  const dir = storageDir();
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const manifest = {};
  for (const [key, value] of Object.entries(entries)) {
    manifest[key] = null;
    fs.writeFileSync(path.join(dir, crypto.createHash('md5').update(key).digest('hex')), value);
  }
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest));
}

const login = async (email, password = PASS) => (await (await fetch(`${API}/auth/login`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password, clientType: 'mobile' }),
})).json());
const get = async (auth, p) => (await fetch(`${API}${p}`, { headers: { authorization: `Bearer ${auth.accessToken}` } })).json();

async function launchAs(auth) {
  try { simctl('terminate', 'booted', BUNDLE); } catch { /* not running */ }
  const entries = { 'shelf.theme': JSON.stringify({ presetId: THEME }) };
  if (auth) Object.assign(entries, { accessToken: auth.accessToken, refreshToken: auth.refreshToken, user: JSON.stringify(auth.user) });
  writeStorage(entries);
  // A cold dev client reopens the last project, so start it first and then point it at this Metro.
  simctl('launch', 'booted', BUNDLE);
  await wait(4000);
  simctl('openurl', 'booted', `${SCHEME}expo-development-client/?url=${encodeURIComponent(METRO)}`);
  await wait(8000);
  await untilStill(path.join(OUT, '.launch.png'));
  fs.rmSync(path.join(OUT, '.launch.png'), { force: true });
}

/** Screenshots until two frames in a row match (loaded, nothing animating), or 15s pass. */
async function untilStill(file) {
  let last = null;
  for (let t = 0; t < 15000; t += 1500) {
    await wait(1500);
    simctl('io', 'booted', 'screenshot', '--type=png', file);
    const hash = crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex');
    if (hash === last) return true;
    last = hash;
  }
  return false;
}

const manifest = [];
async function shoot(screen, variant, params) {
  const query = params ? `?${new URLSearchParams(params)}` : '';
  if (screen) simctl('openurl', 'booted', `${SCHEME}dev/${screen}${query}`);
  const name = `${screen || 'Launch'}${variant ? `__${variant}` : ''}`;
  const settled = await untilStill(path.join(OUT, `${name}.png`));
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '72', path.join(OUT, `${name}.png`), '--out', path.join(OUT, `${name}.jpg`)], { stdio: 'ignore' });
  fs.rmSync(path.join(OUT, `${name}.png`));
  manifest.push({ name, screen: screen || 'Login', params: params || null, settled });
  console.log(name, settled ? '' : '(still changing after 15s: likely a spinner)');
}

(async () => {
  const dir = storageDir();
  if (!fs.existsSync(BACKUP) && fs.existsSync(dir)) fs.cpSync(dir, BACKUP, { recursive: true });
  try {
    await launchAs(null);
    await shoot(null, '');
    await shoot('Signup');

    const alex = await login('alex@example.com');
    const lists = (await get(alex, '/lists')).lists;
    const byType = (t) => lists.find((l) => l.type === t);
    const tasks = (await get(alex, '/tasks')).tasks || [];
    const today = new Date();
    const iso = (d) => d.toISOString().slice(0, 10);
    const occ = await get(alex, `/events/occurrences?from=${iso(new Date(today - 7 * 864e5))}&to=${iso(new Date(+today + 60 * 864e5))}`);
    const eventId = (occ.occurrences || [])[0]?.event?._id;
    const sessions = (await get(alex, '/workouts/sessions')).sessions || [];
    const workoutList = byType('workout');
    const days = ((await get(alex, `/lists/${workoutList._id}`)).tasks || []).filter((t) => !t.parent);
    const exercises = (await get(alex, `/workouts/workout-days/${days[0]?._id}/exercises`)).exercises || {};
    const exercise = [...(exercises.warmup || []), ...(exercises.main || [])][0];
    const hobbyTask = ((await get(alex, `/lists/${byType('hobby')._id}`)).tasks || [])[0];

    await launchAs(alex);
    const alexScreens = [
      ['TodayTab'], ['ListsTab'], ['CalendarTab'], ['MoreTab'],
      ['WeekOverview'], ['TaskList'], ['Archive'], ['Notifications'], ['Settings'], ['NotificationSettings'],
      ['TaskDetail', '', { taskId: tasks[0]?._id }],
      ['CreateTask'],
      ...['standard', 'shopping', 'household', 'project', 'hobby', 'event'].map((t) => ['ListDetail', t, { listId: byType(t)?._id }]),
      ['CreateListWizard'], ['TemplateBank'], ['HouseholdWizard'],
      ['EventDetail', '', { eventId }], ['EventForm'],
      ['WorkoutList'], ['WorkoutPhase', '', { phaseId: workoutList._id }], ['ProgrammeEdit', '', { phaseId: workoutList._id }],
      ['WorkoutDay', '', { workoutDayId: days[0]?._id }], ['ActiveWorkout', '', { sessionId: sessions[0]?._id }],
      ['WorkoutHistory'], ['WorkoutSessionDetail', '', { sessionId: sessions[0]?._id }],
      ['ExerciseHistory', '', { exerciseId: exercise?.templateRef?._id || exercise?.templateRef || exercise?._id, exerciseName: exercise?.title || '' }],
      ['WorkoutBuilder'], ['RoundTimer'], ['ActivePractice', '', { taskId: hobbyTask?._id }],
      ['Contacts'], ['ContactSync'], ['CreateGroup'], ['BugReport'],
    ];
    for (const [screen, variant, params] of alexScreens) await shoot(screen, variant, params);

    // Groups, people and the circle come from the persona seed.
    const leo = await login('leo@example.com', PERSONA_PASS);
    const groups = (await get(leo, '/groups')).groups || [];
    const circle = await get(leo, `/circle?date=${iso(today)}`);
    const followed = (circle.following || [])[0]?.person?._id;
    await launchAs(leo);
    for (const [screen, variant, params] of [
      ['TodayTab', 'persona'], ['People'], ['GroupDetail', '', { groupId: groups[0]?._id }],
      ['Circle'], ['PersonDay', '', { userId: followed, date: iso(today) }],
    ]) await shoot(screen, variant, params);
  } finally {
    try { simctl('terminate', 'booted', BUNDLE); } catch { /* not running */ }
    if (fs.existsSync(BACKUP)) {
      fs.rmSync(dir, { recursive: true, force: true });
      fs.cpSync(BACKUP, dir, { recursive: true });
      fs.rmSync(BACKUP, { recursive: true, force: true });
    }
    fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ theme: THEME, takenAt: new Date().toISOString(), shots: manifest }, null, 2));
  }
})();
