// Screenshots every web route against a local backend seeded with seedShowcase.js and
// seedPersonas.js. See tools/ux-map/README.md. Needs playwright-core (npm i --no-save playwright-core).
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const API = process.env.UX_API || 'http://localhost:5055/api';
const WEB = process.env.UX_WEB || 'http://localhost:3055';
const OUT = process.env.UX_OUT || path.join(process.cwd(), 'ux-screenshots', 'web');
const PASS = process.env.SHOWCASE_PASSWORD;
const PERSONA_PASS = process.env.PERSONA_PASSWORD || PASS;
const THEME = process.env.UX_THEME || 'violet';
fs.mkdirSync(OUT, { recursive: true });

const login = async (email, password = PASS) => (await (await fetch(`${API}/auth/login`, {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }),
})).json());
const get = async (auth, p) => (await fetch(`${API}${p}`, { headers: { authorization: `Bearer ${auth.accessToken}` } })).json();

async function session(browser, auth) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(({ a, theme }) => {
    localStorage.setItem('shelf.theme', JSON.stringify({ presetId: theme }));
    if (a) {
      localStorage.setItem('accessToken', a.accessToken);
      localStorage.setItem('refreshToken', a.refreshToken);
      localStorage.setItem('user', JSON.stringify(a.user));
    }
  }, { a: auth, theme: THEME });
  return ctx;
}

const manifest = [];
async function shoot(ctx, name, url, before, route) {
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.url().startsWith(API) && r.status() >= 400) errors.push(`${r.status()} ${r.url().replace(API, '')}`); });
  await page.goto(`${WEB}${url}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  if (before) { try { await before(page); await page.waitForTimeout(600); } catch (e) { errors.push(`setup: ${e.message.split('\n')[0]}`); } }
  const file = path.join(OUT, `${name}.jpg`);
  await page.screenshot({ path: file, type: 'jpeg', quality: 72, fullPage: true });
  const finalUrl = page.url().replace(WEB, '');
  await page.close();
  const row = { name, route, url, finalUrl, errors };
  manifest.push(row);
  console.log(JSON.stringify(row));
}

const openAccountMenu = (p) => p.getByRole('button', { name: 'Account menu' }).click();

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  const anon = await session(browser, null);
  await shoot(anon, 'login', '/login', null, '/login');
  await shoot(anon, 'signup', '/signup', null, '/signup');
  await shoot(anon, 'coach_signup', '/coach/signup', null, '/coach/signup');

  const alex = await login('alex@example.com');
  const lists = (await get(alex, '/lists')).lists;
  const byType = (t) => lists.find((l) => l.type === t);
  const tasks = (await get(alex, '/tasks')).tasks || [];
  const today = new Date();
  const from = new Date(today - 7 * 864e5).toISOString().slice(0, 10);
  const to = new Date(+today + 60 * 864e5).toISOString().slice(0, 10);
  const occ = await get(alex, `/events/occurrences?from=${from}&to=${to}`);
  const eventId = (occ.occurrences || [])[0]?.event?._id;
  const sessions = (await get(alex, '/workouts/sessions')).sessions || [];
  const workoutList = byType('workout');
  const workoutTasks = (await get(alex, `/lists/${workoutList._id}`)).tasks || [];
  const day = workoutTasks.find((t) => t.type === 'workout_day' || t.taskType === 'workout' || t.metadata) || workoutTasks[0];
  const adminUsers = (await get(alex, '/admin/users')).users || [];

  const a = await session(browser, alex);
  const routes = [
    ['overview', '/overview', null, '/overview'],
    ['overview_month', '/overview?view=month', null, '/overview'],
    ['home', '/home', null, '/home'],
    ['tasks', '/tasks', null, '/tasks'],
    ['tasks_new', '/tasks/new', null, '/tasks/new'],
    ['tasks_id', `/tasks/${tasks[0]?._id}`, null, '/tasks/:id'],
    ['lists', '/lists', null, '/lists'],
    ['lists_id_standard', `/lists/${byType('standard')._id}`, null, '/lists/:id'],
    ['lists_id_shopping', `/lists/${byType('shopping')._id}`, null, '/lists/:id'],
    ['lists_id_household', `/lists/${byType('household')._id}`, null, '/lists/:id'],
    ['lists_id_project', `/lists/${byType('project')._id}`, null, '/lists/:id'],
    ['lists_id_hobby', `/lists/${byType('hobby')._id}`, null, '/lists/:id'],
    ['lists_id_workout', `/lists/${workoutList._id}`, null, '/lists/:id'],
    ['lists_id_event', `/lists/${byType('event')._id}`, null, '/lists/:id'],
    ['week', '/week', null, '/week'],
    ['calendar', '/calendar', null, '/calendar'],
    ['archive', '/archive', null, '/archive'],
    ['events_new', '/events/new', null, '/events/new'],
    ['events_id', `/events/${eventId}`, null, '/events/:id'],
    ['events_id_edit', `/events/${eventId}/edit`, null, '/events/:id/edit'],
    ['list-templates', '/list-templates', null, '/list-templates'],
    ['list-templates_household', '/list-templates/household-chores', null, '/list-templates/:type'],
    ['template-bank', '/template-bank', null, '/template-bank'],
    ['settings', '/settings', null, '/settings'],
    ['theme-lab', '/theme-lab', null, '/theme-lab'],
    ['workouts', '/workouts', null, '/workouts'],
    ['workouts_new', '/workouts/new', null, '/workouts/new'],
    ['workouts_day_id', `/workouts/day/${day?._id}`, null, '/workouts/day/:workoutDayId'],
    ['workouts_active_id', `/workouts/active/${sessions[0]?._id}`, null, '/workouts/active/:sessionId'],
    ['workouts_history', '/workouts/history', null, '/workouts/history'],
    ['workouts_session_id', `/workouts/session/${sessions[0]?._id}`, null, '/workouts/session/:sessionId'],
    ['admin', '/admin', null, '/admin'],
    ['admin_users_id', `/admin/users/${adminUsers[0]?._id}`, null, '/admin/users/:userId'],
    ['admin_tickets', '/admin/tickets', null, '/admin/tickets'],
    ['shell_account_menu', '/home', openAccountMenu, '(shell)'],
    ['shell_command_palette', '/home', (p) => p.keyboard.press('Meta+k'), '(shell)'],
    ['shell_report_bug', '/home', async (p) => { await openAccountMenu(p); await p.getByRole('button', { name: /Report a bug/ }).click(); }, '(shell)'],
    ['shell_notifications', '/lists/' + byType('project')._id, (p) => p.getByRole('button', { name: /Notifications/ }).first().click(), '(shell)'],
    ['shell_phone_width', '/home', (p) => p.setViewportSize({ width: 390, height: 844 }), '(shell)'],
    ['coaching_redirect_for_member', '/clients', null, '/clients'],
  ];
  for (const [n, u, b, r] of routes) await shoot(a, n, u, b, r);

  // Groups and the circle come from the persona seed: Leo's housemates (group "Elm") share days with each other.
  const leo = await login('leo@example.com', PERSONA_PASS);
  const groups = (await get(leo, '/groups')).groups || [];
  const circle = await get(leo, `/circle?date=${today.toISOString().slice(0, 10)}`);
  const followed = (circle.following || [])[0]?.person?._id;
  const l = await session(browser, leo);
  for (const [n, u, r] of [
    ['groups', '/groups', '/groups'],
    ['groups_id', `/groups/${groups[0]?._id}`, '/groups/:id'],
    ['groups_id_month', `/groups/${groups[0]?._id}?view=month`, '/groups/:id'],
    ['circle', '/circle', '/circle'],
    ['circle_userId', `/circle/${followed}`, '/circle/:userId'],
    ['overview_persona', '/overview', '/overview'],
  ]) await shoot(l, n, u, null, r);

  const jordan = await login('jordan@example.com');
  const programmes = (await get(jordan, '/programmes')).programmes || [];
  const clients = (await get(jordan, '/trainer/clients')).clients || [];
  const clientId = clients[0]?._id;
  // The showcase client is Alex, so Alex's sessions are the coach's client sessions.
  const clientSession = sessions[0]?._id;
  const j = await session(browser, jordan);
  for (const [n, u, r] of [
    ['coach_home_landing', '/', '/clients'],
    ['clients', '/clients', '/clients'],
    ['clients_id', `/clients/${clientId}`, '/clients/:clientId'],
    ['clients_id_sessions_id', `/clients/${clientId}/sessions/${clientSession}`, '/clients/:clientId/sessions/:sessionId'],
    ['programmes', '/programmes', '/programmes'],
    ['programmes_new', '/programmes/new', '/programmes/new'],
    ['programmes_import', '/programmes/import', '/programmes/import'],
    ['programmes_id', `/programmes/${programmes[0]?._id}`, '/programmes/:listId'],
    ['exercises', '/exercises', '/exercises'],
  ]) await shoot(j, n, u, null, r);
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ theme: THEME, takenAt: new Date().toISOString(), shots: manifest }, null, 2));
})();
