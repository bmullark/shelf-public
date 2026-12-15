// Scans a source tree into per-file facts: local imports, RTK hooks, navigation
// calls and visible action labels.
const fs = require('fs');
const path = require('path');

const EXTS = ['.tsx', '.ts', '.jsx', '.js'];
const IGNORED = /(\.test\.|\.spec\.|__tests__|__mocks__|\.d\.ts$|setupTests|\.stories\.)/;

const listFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'node_modules' ? [] : listFiles(full);
    return EXTS.includes(path.extname(e.name)) ? [full] : [];
  });

const resolveImport = (from, spec) => {
  const base = path.resolve(path.dirname(from), spec);
  const candidates = [base, ...EXTS.map((e) => base + e), ...EXTS.map((e) => path.join(base, `index${e}`))];
  return candidates.find((c) => fs.existsSync(c) && fs.statSync(c).isFile()) || null;
};

const IMPORT = /(?:from\s+|import\(\s*|require\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g;
const TYPE_IMPORT = /import\s+type\s+[^;]*?from\s+['"][^'"]+['"];?/g;
const PACKAGE_IMPORT = /from\s+['"](@indy-kitty\/[\w-]+)['"]/g;
const HOOK = /\buse(?:Lazy)?[A-Z]\w*(?:Query|Mutation)\b/g;
const NAV_CALL = /\b(?:navigate|push|replace|reset|navigateTo|goTo)\w*\(/g;
const LITERAL_PATH = /(['"`])(\/[A-Za-z][^'"`\s]*)\1/g;
const LABELS = [
  /\b(?:label|title|accessibilityLabel|aria-label|confirmLabel|actionLabel)\s*[=:]\s*\{?\s*['"]([^'"{}\n]{2,48})['"]/g,
  /<(?:button|Button|Link|NavLink)\b[^>]*>\s*([A-Za-z][^<>{}\n]{1,40}?)\s*<\/(?:button|Button|Link|NavLink)>/g,
];

/** Facts for one file. `navNames` = quoted capitalised names inside navigate()/push()… calls. */
const scanFile = (file) => {
  const src = fs.readFileSync(file, 'utf8');
  const resolve = (text) => [...text.matchAll(IMPORT)].map(([, s]) => resolveImport(file, s)).filter(Boolean);
  const imports = resolve(src.replace(TYPE_IMPORT, ''));
  const typeImports = resolve((src.match(TYPE_IMPORT) || []).join('\n'));
  const navNames = new Set();
  const navPaths = new Set();
  for (const m of src.matchAll(NAV_CALL)) {
    const window = src.slice(m.index, m.index + 180);
    for (const [, n] of window.matchAll(/['"]([A-Z][A-Za-z]+)['"]/g)) navNames.add(n);
    const lit = window.match(/\(\s*(['"`])(\/[^'"`]*)\1/);
    if (lit) navPaths.add(lit[2]);
    if (/\(\s*-1\s*\)/.test(window.slice(0, 20))) navPaths.add('BACK');
  }
  for (const [, n] of src.matchAll(/\bscreen:\s*'([A-Z]\w+)'/g)) navNames.add(n);
  return {
    file,
    imports: [...new Set(imports)],
    typeImports: [...new Set(typeImports)],
    packages: [...new Set([...src.matchAll(PACKAGE_IMPORT)].map(([, p]) => p))],
    hooks: [...new Set(src.match(HOOK) || [])],
    navNames: [...navNames],
    navPaths: [...navPaths],
    literalPaths: [...new Set([...src.matchAll(LITERAL_PATH)].map(([, , p]) => p))],
    labels: [...new Set(LABELS.flatMap((re) => [...src.matchAll(re)].map(([, l]) => l.trim())))],
  };
};

/** Every non-test source file under `roots`, keyed by absolute path. */
const scanTree = (roots) => {
  const facts = new Map();
  for (const root of roots) {
    const files = fs.statSync(root).isDirectory() ? listFiles(root) : [root];
    for (const f of files) if (!IGNORED.test(f)) facts.set(f, scanFile(f));
  }
  return facts;
};

/**
 * Files reachable from `entry` through local imports, not entering `stopAt` (other
 * screens). `withTypes` also follows `import type`, for dead-file detection.
 */
const closure = (facts, entry, stopAt = new Set(), withTypes = false) => {
  const seen = new Set([entry]);
  const stack = [entry];
  while (stack.length) {
    const f = facts.get(stack.pop());
    for (const next of [...(f?.imports || []), ...(withTypes ? f?.typeImports || [] : [])]) {
      if (seen.has(next) || stopAt.has(next) || !facts.has(next)) continue;
      seen.add(next);
      stack.push(next);
    }
  }
  return seen;
};

module.exports = { scanTree, closure, resolveImport };
