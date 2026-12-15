// Assembles the UX map: screens, their navigation edges and API calls, plus the
// unreachable/unused findings.
const fs = require('fs');
const path = require('path');
const { scanTree, closure } = require('./graph');
const { parseClientEndpoints, parseBackendRoutes, pairEndpoints } = require('./api');
const { webRoutes, mobileScreens, rel } = require('./platforms');
const { normalisePath, bestMatch } = require('./paths');

const uniq = (xs) => [...new Set(xs)].sort();

/** Per-screen facts from the screen file plus every component it imports (not other screens). */
const screenFacts = (facts, file, stopAt, hookToEndpoint) => {
  const files = [...closure(facts, file, stopAt)];
  const all = files.map((f) => facts.get(f)).filter(Boolean);
  return {
    files,
    endpoints: uniq(all.flatMap((f) => f.hooks).map((h) => hookToEndpoint[h]).filter(Boolean)),
    navNames: uniq(all.flatMap((f) => f.navNames)),
    navPaths: uniq(all.flatMap((f) => [...f.navPaths, ...f.literalPaths])),
    labels: uniq(all.flatMap((f) => f.labels)).slice(0, 60),
  };
};

const reachable = (start, edges) => {
  const seen = new Set(start);
  const queue = [...start];
  while (queue.length) for (const n of edges[queue.shift()] || []) if (!seen.has(n)) { seen.add(n); queue.push(n); }
  return seen;
};

const buildWeb = (root, facts, hookToEndpoint) => {
  const src = path.join(root, 'frontend/src');
  const routes = webRoutes(path.join(src, 'app/App.tsx'), path.join(src, 'routes/CoachingRoute.tsx'))
    .filter((r) => r.file && r.path !== '*' && r.path !== '/');
  const patterns = routes.map((r) => r.pattern);
  const layout = path.join(src, 'components/Shell/AppShell.tsx');
  const stopAt = new Set([...routes.map((r) => r.file), layout]);
  const broken = [];
  const screens = [{ path: '(shell)', component: 'AppShell', file: layout, guard: 'All' }, ...routes].map((r) => {
    const f = screenFacts(facts, r.file, new Set([...stopAt].filter((x) => x !== r.file)), hookToEndpoint);
    const links = [];
    for (const p of f.navPaths) {
      if (p === 'BACK') continue;
      const hit = p === '/' ? '/home' : bestMatch(normalisePath(p), patterns);
      if (hit) links.push(routes.find((x) => x.pattern === hit).path);
      else if (f.files.some((x) => facts.get(x).navPaths.includes(p))) broken.push({ from: r.path, to: p });
    }
    return { ...r, file: rel(root, r.file), links: uniq(links).filter((l) => l !== r.path), endpoints: f.endpoints, labels: f.labels, components: f.files.filter((x) => x !== r.file).map((x) => rel(root, x)).sort() };
  });
  const edges = Object.fromEntries(screens.map((s) => [s.path, s.links]));
  const shellLinks = edges['(shell)'];
  for (const s of screens) if (s.path !== '(shell)') edges[s.path] = uniq([...s.links, ...shellLinks]);
  const fromLogin = reachable(['/login'], edges);
  const fromHome = reachable(['/home'], edges);
  return {
    screens: screens.map((s) => ({ ...s, reachableFromHome: s.path === '(shell)' || fromHome.has(s.path) || fromLogin.has(s.path) })),
    brokenLinks: broken,
  };
};

const buildMobile = (root, facts, hookToEndpoint) => {
  const nav = path.join(root, 'mobile/src/navigation');
  const raw = mobileScreens(path.join(nav, 'AppNavigator.tsx'), path.join(nav, 'TabNavigator.tsx'));
  const byName = new Map();
  for (const s of raw) {
    const prev = byName.get(s.name);
    byName.set(s.name, prev ? { ...prev, auth: 'both' } : s);
  }
  const navFiles = [path.join(nav, 'AppNavigator.tsx'), path.join(nav, 'TabNavigator.tsx')];
  const list = [...byName.values()].filter((s) => s.file && s.name !== 'Tabs');
  const names = new Set([...list.map((s) => s.name), 'Tabs']);
  const stopAt = new Set([...list.map((s) => s.file), ...navFiles]);
  const screens = list.map((s) => {
    const f = screenFacts(facts, s.file, new Set([...stopAt].filter((x) => x !== s.file)), hookToEndpoint);
    const links = f.navNames.filter((n) => names.has(n) && n !== s.name).map((n) => (n === 'Tabs' ? 'TodayTab' : n));
    return { ...s, file: rel(root, s.file), links: uniq(links), endpoints: f.endpoints, labels: f.labels, components: f.files.filter((x) => x !== s.file).map((x) => rel(root, x)).sort() };
  });
  const tabs = screens.filter((s) => s.navigator === 'Tabs').map((s) => s.name);
  const edges = Object.fromEntries(screens.map((s) => [s.name, uniq([...s.links, ...(s.navigator === 'Tabs' ? tabs : [])])]));
  const seen = reachable(['Login', ...tabs], edges);
  const screenDir = path.join(root, 'mobile/src/screens');
  const registered = new Set(list.map((s) => s.file));
  const unregistered = fs.readdirSync(screenDir)
    .map((f) => path.join(screenDir, f))
    .filter((f) => /\.tsx$/.test(f) && !/\.test\./.test(f) && !registered.has(f))
    .map((f) => rel(root, f));
  return { screens: screens.map((s) => ({ ...s, reachableFromHome: seen.has(s.name) })), unregistered };
};

const build = (root) => {
  const endpoints = parseClientEndpoints(fs.readFileSync(path.join(root, 'packages/shared/src/api.ts'), 'utf8'));
  const routes = parseBackendRoutes(path.join(root, 'backend/src'));
  pairEndpoints(endpoints, routes);
  const hookToEndpoint = Object.fromEntries(endpoints.flatMap((e) => e.hooks.map((h) => [h, e.name])));

  const webFacts = scanTree([path.join(root, 'frontend/src')]);
  const mobileFacts = scanTree([path.join(root, 'mobile/index.ts'), path.join(root, 'mobile/App.tsx'), path.join(root, 'mobile/src')]);
  const sharedFacts = scanTree([path.join(root, 'packages/shared/src')]);

  const web = buildWeb(root, webFacts, hookToEndpoint);
  const mobile = buildMobile(root, mobileFacts, hookToEndpoint);
  const purposes = JSON.parse(fs.readFileSync(path.join(root, 'docs/ux/purposes.json'), 'utf8'));
  const kind = Object.fromEntries(endpoints.map((e) => [e.name, e.kind]));
  const describe = (screens, table, key) => screens.forEach((s) => {
    s.purpose = table[s[key]] || null;
    s.loads = s.endpoints.filter((e) => kind[e] === 'query');
    s.actions = s.endpoints.filter((e) => kind[e] === 'mutation');
    delete s.endpoints;
  });
  const missingPurposes = [
    ...web.screens.filter((s) => !purposes.web[s.path]).map((s) => `web ${s.path}`),
    ...mobile.screens.filter((s) => !purposes.mobile[s.name]).map((s) => `mobile ${s.name}`),
  ];
  const stalePurposes = [
    ...Object.keys(purposes.web).filter((k) => !web.screens.some((s) => s.path === k)).map((k) => `web ${k}`),
    ...Object.keys(purposes.mobile).filter((k) => !mobile.screens.some((s) => s.name === k)).map((k) => `mobile ${k}`),
  ];

  const deadFiles = (facts, entry) => {
    const live = closure(facts, entry, new Set(), true);
    return [...facts.keys()].filter((f) => !live.has(f)).map((f) => rel(root, f)).sort();
  };
  const usedHooks = new Set([...webFacts.values(), ...mobileFacts.values(), ...sharedFacts.values()]
    .filter((f) => !f.file.endsWith('api.ts')).flatMap((f) => f.hooks));
  const usage = (name, screens) => screens.filter((s) => s.endpoints.includes(name)).map((s) => s.path || s.name);
  const api = endpoints.map((e) => ({
    name: e.name, kind: e.kind, method: e.method, path: e.path, route: e.route,
    web: usage(e.name, web.screens), mobile: usage(e.name, mobile.screens),
    used: e.hooks.some((h) => usedHooks.has(h)),
  }));
  describe(web.screens, purposes.web, 'path');
  describe(mobile.screens, purposes.mobile, 'name');

  return {
    missingPurposes,
    stalePurposes,
    api,
    backendRoutes: routes.map((r) => ({ method: r.method, path: r.path, file: r.file, clients: r.clients || [] })),
    web: { ...web, deadFiles: deadFiles(webFacts, path.join(root, 'frontend/src/index.tsx')) },
    mobile: { ...mobile, deadFiles: deadFiles(mobileFacts, path.join(root, 'mobile/index.ts')) },
  };
};

module.exports = { build };
