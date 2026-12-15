// Code for the "Map to guest rows" node in wedding-rsvp-sync.workflow.json.
// Kept here so it can be tested; buildWorkflow.js copies it into the workflow.
//
// Input: either the wedding site's webhook call ({ body: { event, party } }) or
// its full export ({ parties: [...] }). Output: batches of indy-kitty guest rows
// for PUT /api/integrations/guests.
const BATCH_SIZE = 500;

// SQLite's datetime('now') is UTC without a zone ("2026-12-04 10:00:00").
const toIso = (value) => {
  if (!value) return null;
  const date = new Date(value.includes('T') ? value : `${value.replace(' ', 'T')}Z`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const statusOf = (attending) => (attending === true ? 'yes' : attending === false ? 'no' : 'pending');

const guests = [];
for (const item of $input.all()) {
  const parties = item.json.body?.party ? [item.json.body.party] : item.json.parties ?? [];
  for (const party of parties) {
    for (const guest of party.guests ?? []) {
      guests.push({
        externalId: `wedding-guest-${guest.id}`,
        name: `${guest.firstName} ${guest.lastName}`.trim(),
        status: statusOf(guest.attending),
        party: party.name ?? null,
        dayAfter: guest.attending === true && Boolean(guest.attendingDayAfter),
        dietary: guest.dietary || null,
        note: party.message || null,
        respondedAt: toIso(party.respondedAt),
      });
    }
  }
}

const batches = [];
for (let i = 0; i < guests.length; i += BATCH_SIZE) {
  batches.push({ json: { guests: guests.slice(i, i + BATCH_SIZE) } });
}
return batches;
