// Finds each platform's screens: web routes from App.tsx, mobile screens from the
// React Navigation stack and tab navigators.
const fs = require('fs');
const path = require('path');
const { resolveImport } = require('./graph');
const { normalisePath } = require('./paths');

/** Follows `export { Name } from './X'` barrels to the file that defines Name. */
const resolveExport = (file, name, depth = 0) => {
  if (!file || depth > 4) return file;
  const src = fs.readFileSync(file, 'utf8');
  for (const [, names, spec] of src.matchAll(/export\s*\{([^}]*)\}\s*from\s*['"](\.[^'"]+)['"]/g)) {
    if (names.split(',').some((n) => n.trim().split(/\s+as\s+/).pop() === name)) {
      return resolveExport(resolveImport(file, spec), name, depth + 1);
    }
  }
  for (const [, spec] of src.matchAll(/export\s*\*\s*from\s*['"](\.[^'"]+)['"]/g)) {
    const target = resolveImport(file, spec);
    if (target && new RegExp(`export\\s+(const|function|class)\\s+${name}\\b`).test(fs.readFileSync(target, 'utf8'))) return target;
  }
  return file;
};

/** `{ Name: absolutePath }` for every named import in a file. */
const importedNames = (file) => {
  const src = fs.readFileSync(file, 'utf8');
  const out = {};
  for (const [, names, spec] of src.matchAll(/import\s*\{([^}]+)\}\s*from\s*['"](\.[^'"]+)['"]/g)) {
    const target = resolveImport(file, spec);
    for (const n of names.split(',').map((s) => s.trim().split(/\s+as\s+/).pop()).filter(Boolean)) {
      out[n] = resolveExport(target, n);
    }
  }
  return out;
};

const ROUTE_LINE = /<Route\s+(?:path="([^"]*)"|index)\s+element=\{<(\w+)(?:\s+page="(\w+)")?/;
const GUARD_OPEN = /<Route\s+(?:path="[^"]*"\s+)?element=\{<(\w+)\s*\/>\}>/;

/** Web routes: `{ path, pattern, component, file, guard }`. */
const webRoutes = (appFile, coachingRouteFile) => {
  const names = importedNames(appFile);
  const routes = [];
  const guards = [];
  for (const line of fs.readFileSync(appFile, 'utf8').split('\n')) {
    const opener = line.match(GUARD_OPEN);
    if (opener) { guards.push(opener[1]); continue; }
    if (/<\/Route>/.test(line)) { guards.pop(); continue; }
    const m = line.match(ROUTE_LINE);
    if (!m) continue;
    const [, p, component, page] = m;
    const routePath = m[0].includes('index') && p === undefined ? '/' : `/${p}`;
    const guard = guards.filter((g) => g !== 'Layout' && g !== 'AppShell').pop() || 'Public';
    const file = page
      ? resolveExport(resolveImport(coachingRouteFile, `../pages/${page}`), page)
      : names[component];
    routes.push({
      path: routePath === '/*' ? '*' : routePath,
      pattern: normalisePath(routePath),
      component: page || component,
      file,
      guard: page ? 'CoachingRoute' : guard,
    });
  }
  return routes;
};

const SCREEN = /<(Stack|Tab)\.Screen\s+name="(\w+)"\s+component=\{(\w+)\}/g;

/** Mobile screens: `{ name, component, file, navigator, auth }`. */
const mobileScreens = (appNavFile, tabNavFile) => {
  const out = [];
  for (const [navFile, kind] of [[appNavFile, 'stack'], [tabNavFile, 'tab']]) {
    const src = fs.readFileSync(navFile, 'utf8');
    const names = importedNames(navFile);
    const split = src.indexOf(') : (');
    for (const m of src.matchAll(SCREEN)) {
      const [, , name, component] = m;
      out.push({
        name,
        component,
        file: names[component],
        navigator: kind === 'tab' ? 'Tabs' : 'Root stack',
        auth: kind === 'tab' || split < 0 || m.index < split ? 'signed-in' : 'signed-out',
      });
    }
  }
  return out;
};

const rel = (root, f) => (f ? path.relative(root, f) : null);

module.exports = { webRoutes, mobileScreens, importedNames, resolveExport, rel };
