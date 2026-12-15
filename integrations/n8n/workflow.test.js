// node --test integrations/n8n
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const workflow = JSON.parse(fs.readFileSync(path.join(__dirname, 'wedding-rsvp-sync.workflow.json'), 'utf8'));
const node = (name) => workflow.nodes.find((n) => n.name === name);

// Runs the Code node's JavaScript the way n8n does: a function body with $input in scope.
const runMapNode = (items) => {
  const code = node('Map to guest rows').parameters.jsCode;
  // eslint-disable-next-line no-new-func
  return new Function('$input', code)({ all: () => items.map((json) => ({ json })) });
};

const party = {
  id: 1,
  name: 'The Murphys',
  message: 'Can’t wait!',
  respondedAt: '2026-12-04 10:00:00',
  guests: [
    { id: 11, firstName: 'Aoife', lastName: 'Murphy', attending: true, attendingDayAfter: true, dietary: 'Vegetarian' },
    { id: 12, firstName: 'Ciarán', lastName: 'Murphy', attending: false, attendingDayAfter: false, dietary: '' },
  ],
};
const unanswered = { id: 2, name: 'Sam Taylor', message: '', respondedAt: null, guests: [{ id: 21, firstName: 'Sam', lastName: 'Taylor', attending: null, attendingDayAfter: false, dietary: '' }] };

test('the committed workflow embeds the current mapGuests.js', () => {
  assert.equal(node('Map to guest rows').parameters.jsCode, fs.readFileSync(path.join(__dirname, 'mapGuests.js'), 'utf8'));
});

test('every connection points at a node that exists', () => {
  const names = new Set(workflow.nodes.map((n) => n.name));
  for (const [from, { main }] of Object.entries(workflow.connections)) {
    assert.ok(names.has(from), from);
    for (const link of main.flat()) assert.ok(names.has(link.node), link.node);
  }
});

test('maps a webhook call to guest rows', () => {
  const [batch, ...more] = runMapNode([{ headers: {}, body: { event: 'rsvp.saved', party } }]);
  assert.equal(more.length, 0);
  assert.deepEqual(batch.json.guests, [
    { externalId: 'wedding-guest-11', name: 'Aoife Murphy', status: 'yes', party: 'The Murphys', dayAfter: true, dietary: 'Vegetarian', note: 'Can’t wait!', respondedAt: '2026-12-04T10:00:00.000Z' },
    { externalId: 'wedding-guest-12', name: 'Ciarán Murphy', status: 'no', party: 'The Murphys', dayAfter: false, dietary: null, note: 'Can’t wait!', respondedAt: '2026-12-04T10:00:00.000Z' },
  ]);
});

test('maps the full export, including guests who have not answered', () => {
  const [batch] = runMapNode([{ parties: [party, unanswered] }]);
  assert.equal(batch.json.guests.length, 3);
  assert.deepEqual(batch.json.guests[2], { externalId: 'wedding-guest-21', name: 'Sam Taylor', status: 'pending', party: 'Sam Taylor', dayAfter: false, dietary: null, note: null, respondedAt: null });
});

test('splits large guest lists into batches of 500', () => {
  const big = { ...unanswered, guests: Array.from({ length: 1201 }, (_, i) => ({ ...unanswered.guests[0], id: i })) };
  assert.deepEqual(runMapNode([{ parties: [big] }]).map((b) => b.json.guests.length), [500, 500, 201]);
});

test('sends nothing when there are no guests', () => {
  assert.deepEqual(runMapNode([{ parties: [] }]), []);
});
