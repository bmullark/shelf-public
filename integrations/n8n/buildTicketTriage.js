// Writes ticket-triage.workflow.json, embedding the Code nodes from
// ticket-triage/. Run after changing them: `node integrations/n8n/buildTicketTriage.js`.
// Credentials are referenced by name only; n8n asks for them on import.
//
// The committed file uses a placeholder GitHub repo. For your own copy:
//   GITHUB_REPO=you/your-repo OUT=./my-triage.json node integrations/n8n/buildTicketTriage.js
// See docs/features/bug-reports.md.
const fs = require('fs');
const path = require('path');

const API = process.env.INDY_KITTY_API_URL || 'https://api.mullark.ie/api';
const GITHUB_REPO = process.env.GITHUB_REPO || 'OWNER/REPO';

const code = (file) => fs.readFileSync(path.join(__dirname, 'ticket-triage', file), 'utf8');
const headerAuth = (name) => ({ httpHeaderAuth: { id: '', name } });
const retry = { retryOnFail: true, maxTries: 3, waitBetweenTries: 5000 };
const json = (expression) => ({ sendBody: true, specifyBody: 'json', jsonBody: `={{ JSON.stringify(${expression}) }}` });
const headers = (pairs) => ({ sendHeaders: true, headerParameters: { parameters: pairs.map(([name, value]) => ({ name, value })) } });
const auth = { authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth' };

const node = (name, type, typeVersion, x, parameters, extra = {}) => ({ parameters, name, type, typeVersion, position: [x, 0], ...extra });
const http = (name, x, parameters, credential, extra = {}) =>
  node(name, 'n8n-nodes-base.httpRequest', 4.2, x, { ...auth, options: {}, ...parameters }, { credentials: headerAuth(credential), ...retry, ...extra });
const codeNode = (name, x, file) => node(name, 'n8n-nodes-base.code', 2, x, { mode: 'runOnceForAllItems', jsCode: code(file) });

const workflow = {
  name: 'Bug report triage (Claude) → GitHub issue',
  nodes: [
    node('Every 15 minutes', 'n8n-nodes-base.scheduleTrigger', 1.2, 0, { rule: { interval: [{ field: 'minutes', minutesInterval: 15 }] } }),
    http('Claim tickets', 220, { method: 'POST', url: `${API}/integrations/tickets/claim`, ...json("{ limit: 5, by: 'claude-api' }") }, 'indy-kitty triage token', {
      notes: 'Claims up to 5 new tickets so nothing else triages them at the same time. Unfinished claims expire after 30 minutes.',
    }),
    codeNode('Build Claude requests', 440, 'buildClaudeRequests.js'),
    http(
      'Ask Claude',
      660,
      {
        method: 'POST',
        url: 'https://api.anthropic.com/v1/messages',
        ...headers([
          ['anthropic-version', '2026-10-21'],
          ['anthropic-beta', 'server-side-fallback-2026-07-01'],
        ]),
        ...json('$json.request'),
        options: { timeout: 120000 },
      },
      'Anthropic API key',
      { notes: 'Claude Opus 5.5 at low effort, with a JSON schema for the verdict. Costs a fraction of a cent per ticket.' }
    ),
    codeNode('Read assessments', 880, 'readAssessments.js'),
    http('Record assessment', 1100, { method: 'PUT', url: `=${API}/integrations/tickets/{{ $json.number }}/assessment`, ...json('$json.assessment') }, 'indy-kitty triage token'),
    codeNode('Keep valid, build issues', 1320, 'buildIssues.js'),
    http(
      'Open GitHub issue',
      1540,
      {
        method: 'POST',
        url: `https://api.github.com/repos/${GITHUB_REPO}/issues`,
        ...headers([
          ['Accept', 'application/vnd.github+json'],
          ['X-GitHub-Api-Version', '2022-11-28'],
        ]),
        ...json('$json.issue'),
      },
      'GitHub issues token',
      { notes: 'The ticket-fix label starts .github/workflows/ticket-fix.yml, which proposes a fix as a PR for you to review.' }
    ),
    http(
      'Record issue link',
      1760,
      {
        method: 'PUT',
        url: `=${API}/integrations/tickets/{{ $('Keep valid, build issues').item.json.number }}/fix`,
        ...json("{ issueUrl: $json.html_url, by: 'claude-api' }"),
      },
      'indy-kitty triage token'
    ),
  ],
  connections: {},
  settings: { executionOrder: 'v1' },
  pinData: {},
};

// A straight line: each node feeds the next.
workflow.nodes.slice(0, -1).forEach((n, i) => {
  workflow.connections[n.name] = { main: [[{ node: workflow.nodes[i + 1].name, type: 'main', index: 0 }]] };
});

const out = process.env.OUT || path.join(__dirname, 'ticket-triage.workflow.json');
fs.writeFileSync(out, `${JSON.stringify(workflow, null, 2)}\n`);
console.log(`Wrote ${path.relative(process.cwd(), out)}`);
