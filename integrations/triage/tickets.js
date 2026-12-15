#!/usr/bin/env node
// Ticket triage from the terminal: what Claude Code runs when you say "check
// the tickets" (docs/guides/ticket-triage.md), and what the GitHub fix
// workflow uses to record its PR. Talks to /api/integrations/tickets with a
// tickets:triage token (backend/src/scripts/triageToken.js).
//
//   node integrations/triage/tickets.js list [--status new]
//   node integrations/triage/tickets.js show 12
//   node integrations/triage/tickets.js claim 12
//   node integrations/triage/tickets.js assess 12 --verdict valid --summary "…" [--area "…"] [--reasoning "…"] [--confidence high]
//   node integrations/triage/tickets.js fix 12 [--issue <url>] [--branch <name>] [--pr <url>]
//   node integrations/triage/tickets.js release 12
//   node integrations/triage/tickets.js close 12 --status fixed|closed [--note "…"]
//
// Config: TRIAGE_API_URL (default https://api.mullark.ie/api), and the token in
// TRIAGE_TOKEN or the file ~/.config/indy-kitty/triage-token. TRIAGE_BY sets who
// is recorded (default claude-code).
const fs = require('fs');
const os = require('os');
const path = require('path');

const TOKEN_FILE = path.join(os.homedir(), '.config', 'indy-kitty', 'triage-token');

const readToken = (env = process.env) => {
  if (env.TRIAGE_TOKEN) return env.TRIAGE_TOKEN.trim();
  try {
    return fs.readFileSync(TOKEN_FILE, 'utf8').trim();
  } catch {
    return null;
  }
};

/** `["assess", "12", "--verdict", "valid"]` → { command, number, flags: { verdict } } */
const parseArgs = (argv) => {
  const [command, ...rest] = argv;
  const flags = {};
  const positional = [];
  for (let i = 0; i < rest.length; i += 1) {
    if (rest[i].startsWith('--')) {
      flags[rest[i].slice(2)] = rest[i + 1];
      i += 1;
    } else positional.push(rest[i]);
  }
  return { command, number: positional[0] ? Number(positional[0]) : undefined, flags };
};

/** The request each command makes: { method, path, body? }. */
const requestFor = ({ command, number, flags }, by) => {
  const need = () => {
    if (!Number.isInteger(number)) throw new Error(`${command} needs a ticket number`);
  };
  switch (command) {
    case 'list':
      return { method: 'GET', path: `/integrations/tickets?status=${encodeURIComponent(flags.status || 'new')}&limit=${flags.limit || 20}` };
    case 'show':
      need();
      return { method: 'GET', path: `/integrations/tickets/${number}` };
    case 'claim':
      need();
      return { method: 'POST', path: `/integrations/tickets/${number}/claim`, body: { by } };
    case 'release':
      need();
      return { method: 'POST', path: `/integrations/tickets/${number}/release`, body: { by } };
    case 'assess':
      need();
      return {
        method: 'PUT',
        path: `/integrations/tickets/${number}/assessment`,
        body: {
          verdict: flags.verdict,
          summary: flags.summary,
          reasoning: flags.reasoning,
          suspectedArea: flags.area,
          confidence: flags.confidence,
          assessedBy: by,
          model: flags.model,
        },
      };
    case 'fix':
      need();
      return { method: 'PUT', path: `/integrations/tickets/${number}/fix`, body: { issueUrl: flags.issue, branch: flags.branch, prUrl: flags.pr, by } };
    case 'close':
      need();
      return { method: 'PUT', path: `/integrations/tickets/${number}/status`, body: { status: flags.status, note: flags.note, by } };
    default:
      throw new Error('Commands: list, show, claim, assess, fix, release, close');
  }
};

/** One readable block per ticket. Report text is the reporter's, so it's fenced as data. */
const formatTicket = (t) => {
  const lines = [
    `#${t.number}  [${t.status}]  ${t.severity}  ${t.title}`,
    `  context: ${[t.context?.platform, t.context?.appVersion && `v${t.context.appVersion}`, t.context?.screen, t.context?.device].filter(Boolean).join(' · ')}`,
    `  reported: ${t.createdAt}`,
  ];
  if (t.description) lines.push('  --- what they were doing (reporter text) ---', ...t.description.split('\n').map((l) => `  | ${l}`));
  if (t.expected) lines.push('  --- what they expected (reporter text) ---', ...t.expected.split('\n').map((l) => `  | ${l}`));
  if (t.assessment) lines.push(`  assessment: ${t.assessment.verdict} by ${t.assessment.assessedBy}: ${t.assessment.summary}`);
  if (t.fix) lines.push(`  fix: ${[t.fix.issueUrl, t.fix.branch, t.fix.prUrl].filter(Boolean).join('  ')}`);
  return lines.join('\n');
};

const run = async (argv, { env = process.env, fetchImpl = fetch, log = console.log } = {}) => {
  const args = parseArgs(argv);
  const token = readToken(env);
  if (!token) throw new Error(`No triage token. Set TRIAGE_TOKEN or write it to ${TOKEN_FILE}`);
  const { method, path: urlPath, body } = requestFor(args, env.TRIAGE_BY || 'claude-code');
  const base = (env.TRIAGE_API_URL || 'https://api.mullark.ie/api').replace(/\/$/, '');

  const res = await fetchImpl(`${base}${urlPath}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${res.status}: ${data.error || 'request failed'}${data.details ? ` ${JSON.stringify(data.details)}` : ''}`);

  if (data.tickets) log(data.tickets.length ? data.tickets.map(formatTicket).join('\n\n') : 'No tickets.');
  else if (data.ticket) log(formatTicket(data.ticket));
  return data;
};

if (require.main === module) {
  run(process.argv.slice(2)).catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = { parseArgs, requestFor, formatTicket, run, readToken };
