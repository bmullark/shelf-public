// Permissions an integration token can carry (IntegrationToken.scopes).
// `guests:write`: upsert guests on the token's one `guests` list (list-scoped).
// `tickets:triage`: read bug report tickets and record assessments and fixes.
// Not tied to a list; only an app admin's token can carry it.
const INTEGRATION_SCOPES = ['guests:write', 'tickets:triage'];
const LIST_SCOPES = ['guests:write'];

// Integration tokens start with this so they're recognisable in logs and secret scanners.
const TOKEN_PREFIX = 'ikt_';

module.exports = { INTEGRATION_SCOPES, LIST_SCOPES, TOKEN_PREFIX };
