#!/usr/bin/env node
// Regenerates docs/ux/screen-map.md and docs/ux/ux-map.json from the code.
//   npm run ux-map            write both files
//   npm run ux-map -- --check exit 1 if either file is out of date
const fs = require('fs');
const path = require('path');
const { build } = require('./lib/build');
const { render } = require('./lib/render');

const root = path.resolve(__dirname, '../..');
const outDir = path.join(root, 'docs/ux');
const model = build(root);
const files = {
  'screen-map.md': render(model),
  'ux-map.json': `${JSON.stringify(model, null, 2)}\n`,
};

const purposeProblems = [
  ...model.missingPurposes.map((k) => `no purpose for ${k}`),
  ...model.stalePurposes.map((k) => `purpose for a screen that no longer exists: ${k}`),
];
if (purposeProblems.length) {
  console.error(`docs/ux/purposes.json needs updating:\n  ${purposeProblems.join('\n  ')}`);
  process.exitCode = 1;
}

if (process.argv.includes('--check')) {
  const stale = Object.entries(files).filter(([name, body]) => {
    const p = path.join(outDir, name);
    return !fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== body;
  });
  if (stale.length) {
    console.error(`UX map out of date: ${stale.map(([n]) => n).join(', ')}. Run \`npm run ux-map\`.`);
    process.exit(1);
  }
  console.log('UX map is up to date.');
} else {
  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, body] of Object.entries(files)) fs.writeFileSync(path.join(outDir, name), body);
  const { web, mobile, api } = model;
  console.log(`Wrote docs/ux: ${web.screens.length} web routes, ${mobile.screens.length} mobile screens, ${api.length} endpoints.`);
}
