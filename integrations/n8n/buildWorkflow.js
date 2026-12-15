// Writes wedding-rsvp-sync.workflow.json, embedding mapGuests.js as the Code
// node. Run after changing either: `node integrations/n8n/buildWorkflow.js`.
// Credentials are referenced by name only; n8n asks for them on import.
//
// The committed file points at a placeholder wedding site. For your own copy:
//   WEDDING_SITE_URL=https://your-site OUT=/tmp/my-workflow.json node integrations/n8n/buildWorkflow.js
const fs = require('fs');
const path = require('path');

const WEDDING_SITE = process.env.WEDDING_SITE_URL || 'https://wedding.example.com';
const INDY_KITTY_API = process.env.INDY_KITTY_API_URL || 'https://api.mullark.ie/api';

const headerAuth = (name) => ({ httpHeaderAuth: { id: '', name } });
const retry = { retryOnFail: true, maxTries: 3, waitBetweenTries: 3000 };

const workflow = {
  name: 'Wedding RSVPs → indy-kitty guest list',
  nodes: [
    {
      parameters: {
        httpMethod: 'POST',
        path: 'wedding-rsvp',
        authentication: 'headerAuth',
        options: {},
      },
      name: 'RSVP saved',
      type: 'n8n-nodes-base.webhook',
      typeVersion: 2,
      position: [0, 0],
      webhookId: 'wedding-rsvp',
      credentials: headerAuth('Wedding site webhook secret'),
      notes: 'The wedding site calls this (RSVP_WEBHOOK_URL) each time a party replies.',
    },
    {
      parameters: { rule: { interval: [{ field: 'hours', hoursInterval: 1 }] } },
      name: 'Every hour',
      type: 'n8n-nodes-base.scheduleTrigger',
      typeVersion: 1.2,
      position: [0, 220],
      notes: 'Full sync: adds new guests, shows unanswered ones, and repairs anything a missed webhook left behind.',
    },
    {
      parameters: {
        url: `${WEDDING_SITE}/api/integrations/parties`,
        authentication: 'genericCredentialType',
        genericAuthType: 'httpHeaderAuth',
        options: {},
      },
      name: 'Fetch all parties',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [240, 220],
      credentials: headerAuth('Wedding site integration token'),
      ...retry,
    },
    {
      parameters: {
        mode: 'runOnceForAllItems',
        jsCode: fs.readFileSync(path.join(__dirname, 'mapGuests.js'), 'utf8'),
      },
      name: 'Map to guest rows',
      type: 'n8n-nodes-base.code',
      typeVersion: 2,
      position: [480, 100],
    },
    {
      parameters: {
        method: 'PUT',
        url: `${INDY_KITTY_API}/integrations/guests`,
        authentication: 'genericCredentialType',
        genericAuthType: 'httpHeaderAuth',
        sendBody: true,
        specifyBody: 'json',
        jsonBody: '={{ JSON.stringify($json) }}',
        options: {},
      },
      name: 'Upsert into indy-kitty',
      type: 'n8n-nodes-base.httpRequest',
      typeVersion: 4.2,
      position: [720, 100],
      credentials: headerAuth('indy-kitty guest list token'),
      notes: 'Idempotent: unchanged guests are skipped. Responds with { received, created, updated, unchanged }.',
      ...retry,
    },
  ],
  connections: {
    'RSVP saved': { main: [[{ node: 'Map to guest rows', type: 'main', index: 0 }]] },
    'Every hour': { main: [[{ node: 'Fetch all parties', type: 'main', index: 0 }]] },
    'Fetch all parties': { main: [[{ node: 'Map to guest rows', type: 'main', index: 0 }]] },
    'Map to guest rows': { main: [[{ node: 'Upsert into indy-kitty', type: 'main', index: 0 }]] },
  },
  settings: { executionOrder: 'v1' },
  pinData: {},
};

const out = process.env.OUT || path.join(__dirname, 'wedding-rsvp-sync.workflow.json');
fs.writeFileSync(out, `${JSON.stringify(workflow, null, 2)}\n`);
console.log(`Wrote ${path.relative(process.cwd(), out)}`);
