// Reads the RTK Query endpoints (packages/shared/src/api.ts) and the Express routes
// (backend/src), and pairs each client endpoint with the route it calls.
const fs = require('fs');
const path = require('path');
const { normalisePath, joinPath, bestMatch } = require('./paths');

const PATH_LITERAL = /['`](\/[A-Za-z0-9_\-/]*(?:\$\{\s*[\w.]+\s*\}[A-Za-z0-9_\-/]*)*)/;
const ENDPOINT_START = /^ {4}(\w+): builder\.(query|mutation)</gm;

const cap = (s) => s[0].toUpperCase() + s.slice(1);

const hookNames = (name, kind) =>
  kind === 'query'
    ? [`use${cap(name)}Query`, `useLazy${cap(name)}Query`]
    : [`use${cap(name)}Mutation`];

/** Endpoints declared in api.ts: name, kind, HTTP method, normalised path, hook names. */
const parseClientEndpoints = (source) => {
  const starts = [...source.matchAll(ENDPOINT_START)];
  return starts.map((m, i) => {
    const block = source.slice(m.index, starts[i + 1]?.index ?? source.length);
    const literal = block.match(PATH_LITERAL);
    const method = block.match(/method:\s*'(\w+)'/);
    const [, name, kind] = m;
    return {
      name,
      kind,
      method: method ? method[1].toUpperCase() : 'GET',
      path: literal ? normalisePath(literal[1]) : null,
      hooks: hookNames(name, kind),
    };
  });
};

const ROUTE_CALL = /router\.(get|post|put|patch|delete)\(\s*'([^']*)'/g;

/** Express routes under app.js mounts, including `router.use('/x', require('./y'))` sub-mounts. */
const parseBackendRoutes = (backendSrc) => {
  const app = fs.readFileSync(path.join(backendSrc, 'app.js'), 'utf8');
  const vars = Object.fromEntries(
    [...app.matchAll(/const (\w+) = require\('\.\/routes\/(\w+)'\)/g)].map(([, v, f]) => [v, f]),
  );
  const routes = [];
  const walk = (file, prefix) => {
    const src = fs.readFileSync(path.join(backendSrc, 'routes', `${file}.js`), 'utf8');
    for (const [, method, p] of src.matchAll(ROUTE_CALL)) {
      routes.push({ method: method.toUpperCase(), path: joinPath(prefix, p), file: `backend/src/routes/${file}.js` });
    }
    for (const [, sub, child] of src.matchAll(/router\.use\(\s*'([^']+)',\s*require\('\.\/(\w+)'\)/g)) {
      walk(child, joinPath(prefix, sub));
    }
  };
  for (const [, mount, v] of app.matchAll(/app\.use\('(\/api[^']*)',\s*(\w+)\)/g)) {
    if (vars[v]) walk(vars[v], mount.replace(/^\/api/, ''));
  }
  return routes;
};

/** Adds `route` (backend match) to each endpoint and `clients` to each route. */
const pairEndpoints = (endpoints, routes) => {
  for (const ep of endpoints) {
    const candidates = routes.filter((r) => r.method === ep.method);
    const pattern = ep.path && bestMatch(ep.path, candidates.map((r) => r.path));
    const route = pattern && candidates.find((r) => r.path === pattern);
    ep.route = route ? `${route.method} ${route.path}` : null;
    if (route) (route.clients = route.clients || []).push(ep.name);
  }
};

module.exports = { parseClientEndpoints, parseBackendRoutes, pairEndpoints, hookNames };
