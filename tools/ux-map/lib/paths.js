// Path helpers shared by the API, backend and web-route parsers.

/** `/lists/${id}/tasks?x=${y}` → `/lists/:/tasks`. Every param name collapses to `:`. */
const normalisePath = (raw) => {
  if (!raw) return null;
  let p = raw
    .replace(/\$\{[^}]*\}/g, ':')
    .replace(/'\s*\+\s*\w+(\.\w+)*\s*(\+\s*')?/g, ':')
    .split('?')[0]
    .replace(/:[A-Za-z_]\w*/g, ':')
    .replace(/:+/g, ':')
    .replace(/\/+$/, '');
  if (!p.startsWith('/')) p = `/${p}`;
  return p === '' ? '/' : p;
};

/** Does a concrete-ish path (`/lists/:`) match a route pattern (`/lists/:`)? */
const matchesPattern = (path, pattern) => {
  const a = path.split('/');
  const b = pattern.split('/');
  if (a.length !== b.length) return false;
  return b.every((seg, i) => seg === ':' || a[i] === ':' || seg === a[i]);
};

/**
 * The pattern a path most likely means. A literal segment in both scores 0, a pattern
 * param 1, and a path param (`${id}`) against a pattern literal (`new`) 2, so
 * `/tasks/${id}` picks `/tasks/:id` over `/tasks/new`.
 */
const bestMatch = (path, patterns) => {
  const score = (pattern) => {
    const a = path.split('/');
    return pattern.split('/').reduce((n, seg, i) => n + (seg === a[i] ? 0 : seg === ':' ? 1 : 2), 0);
  };
  const hits = patterns.filter((p) => matchesPattern(path, p));
  return hits.length ? hits.sort((x, y) => score(x) - score(y))[0] : null;
};

const joinPath = (...parts) => normalisePath(parts.filter(Boolean).join('/').replace(/\/+/g, '/'));

module.exports = { normalisePath, matchesPattern, bestMatch, joinPath };
