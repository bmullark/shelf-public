# Guest lists and integrations

An event can have a **guest list**: one row per guest with their RSVP (yes / no /
unanswered), whether they're coming the day after, dietary needs and the message their
party left. Guests usually come from an outside RSVP form, relayed by an automation
(an n8n workflow) through a token-authenticated API. Model background:
[Task & List System](task-list-system.md) · [data models](../architecture/data-models.md).

## How it looks

- **On the event** (the event overview on web and mobile, see [events](events.md)):
  - Guest lists are for organisers of big events (a wedding). For a dinner or a trip,
    the event's **People** and their replies do the job. An admin adds one from the
    event's **+** / **Add** menu → *List* → *Guest list*. It lives on the event, not in the
    Lists tab (`parentList`).
  - Afterwards it shows a **Guest list** panel. The panel has Yes / No / Unanswered /
    Total tiles, a bar showing the split, and a line like "4 coming the day after ·
    3 with dietary needs".
  - **Show guests** expands it. Filter chips (All · Yes · No · Unanswered · Dietary)
    sit above one row per guest. Each row shows the name, party, a reply pill, a
    "Day after" tag and the dietary note. The party messages follow under
    **Messages**.
- **On the guest list itself** the panel starts expanded. On the web, list admins also
  see **Connect an RSVP form**, where they create and revoke integration tokens. The
  mobile app doesn't mention syncing (an empty list just says "No guests yet"); bulk
  import is for organisers with that access and may become a paid feature.
- Guest lists don't appear on the Lists screens. They belong to their event.

Components: `frontend/src/components/GuestList/` and `mobile/src/components/guest-list/`.
Both read the same shared helpers in `packages/shared/src/utils/guests.ts`:
`summariseGuests`, `filterGuests`, `sortGuests`, `partyNotes` and `splitGuestListLinks`.

## Model

- **The list.** A guest list is a `List` with `type: 'guests'`. The event opens it
  through a "Guest list" task with `subList` set
  ([sub-lists](task-list-system.md#nested-lists-sub-lists)).
  `POST /lists/:id/guest-list` creates both in one go and shares the new list with the
  event's owner, members and admins.
- **A guest.** Each guest is a `Task` on that list, with an `rsvp` sub-document:
  `status`, `externalId`, `party`, `dayAfter`, `dietary`, `note` and `respondedAt`.
  - A reply checks the guest off (`state: 'done'`). The guest list's sub-list progress
    therefore reads as "replies received / invited".
  - A guest added by hand with no `rsvp` counts as unanswered.
- **Not planning items.** Guest lists are excluded from daily plan suggestions
  (`planSuggestionController`), so pending guests never show up as to-dos.

## Integration API

An **integration token** lets an outside system write to one list without a user
session. They're modelled on scoped personal access tokens.

| Property | How |
|---|---|
| Format | `ikt_` + 32 random bytes (base64url). The prefix makes tokens easy to spot in logs and secret scanners. |
| Storage | Only a SHA-256 hash is stored (`IntegrationToken.tokenHash`, `select: false`). The plaintext is returned once, on creation. |
| Scope | `guests:write`, bound to one list. The token can't read anything or touch any other list. |
| Lifetime | Until revoked. It also stops working if its list is archived or deleted, or if its creator is no longer an admin of the list. |
| Visibility | The UI shows each token's name, prefix and when it was last used (`lastUsedAt`). |

The flow:

- **Who can manage tokens.** List admins create and revoke them
  (`/lists/:id/integration-tokens`, see the [API reference](../architecture/api-reference.md#integrations)).
- **How they're checked.** Requests to `/api/integrations/*` are authenticated by
  `middleware/integrationAuth.js`, never by JWT.
- **Writing guests.** `PUT /integrations/guests` upserts by `externalId`
  (`utils/guestSync.js`):
  - Rows that match what's stored aren't written, so sending the same data twice
    changes nothing.
  - The response gives `{ received, created, updated, unchanged }`.
  - Guests missing from a request are left alone, so partial updates are safe.
  - A unique partial index on `{ list, rsvp.externalId }` stops duplicates even under
    concurrent requests.

## The wedding RSVP workflow (n8n)

`integrations/n8n/wedding-rsvp-sync.workflow.json` connects the wedding site
(`../wedding-site`) to a guest list. Neither app knows about the other. The workflow
maps one into the other.

```
RSVP saved (webhook, header secret) ─┐
                                     ├─▶ Map to guest rows (Code) ─▶ Upsert into indy-kitty (PUT, retries ×3)
Every hour ─▶ Fetch all parties ─────┘
```

- **Webhook.** It fires each time a party replies, so the list updates within seconds.
  The wedding site posts `{ event: 'rsvp.saved', party }` to `RSVP_WEBHOOK_URL` with an
  `X-Wedding-Secret` header. It's fire-and-forget: a slow or failing webhook never
  delays or fails a guest's RSVP.
- **Hourly full sync.** It reads `GET /api/integrations/parties` (Bearer
  `INTEGRATION_TOKEN`). That way guests who haven't answered appear as Unanswered, new
  guests appear, and anything a missed webhook left behind is repaired. Because the
  upsert skips unchanged rows, the hourly run is cheap.
- **The Code node** is `integrations/n8n/mapGuests.js`.
  - It turns parties into rows:
    - `externalId` becomes `wedding-guest-<id>`.
    - `attending` true / false / null becomes `yes` / `no` / `pending`.
    - SQLite timestamps become ISO strings.
  - It batches the rows in 500s.
  - `node integrations/n8n/buildWorkflow.js` embeds it into the workflow JSON.
  - `npm run test:integrations` runs the embedded code against fixtures and fails if
    the JSON and the file drift.

### Setting it up

The full walkthrough, including hosting n8n for free and testing, is in [n8n setup](../guides/n8n-setup.md). In short:

1. **Add the guest list.** In indy-kitty, open the event and choose **+ / Add → List →
   Guest list**.
   Then open the guest list (web) → **Connect an RSVP form** → **Create token**, and
   copy the token.
2. **Configure the wedding site.** In its `.env`, set:
   - `INTEGRATION_TOKEN`: a random secret for the full export;
   - `RSVP_WEBHOOK_URL`: the n8n webhook's production URL;
   - `RSVP_WEBHOOK_SECRET`: a random secret for the webhook header.

   Then restart it.
3. **Build your copy of the workflow.** The committed file points at a placeholder wedding
   site (`https://wedding.example.com`). Build your own copy with:

   ```bash
   WEDDING_SITE_URL=https://your-wedding-site OUT=./my-rsvp-workflow.json node integrations/n8n/buildWorkflow.js
   ```

   Set `INDY_KITTY_API_URL` too if you're not using the production API.
4. **Import it into n8n** and create three Header Auth credentials:

   | Credential | Header name | Value |
   |---|---|---|
   | *Wedding site webhook secret* | `X-Wedding-Secret` | `RSVP_WEBHOOK_SECRET` |
   | *Wedding site integration token* | `Authorization` | `Bearer <INTEGRATION_TOKEN>` |
   | *indy-kitty guest list token* | `Authorization` | `Bearer ikt_…` (from step 1) |
5. **Run it once.** Execute the workflow once from **Every hour** to load everyone, then
   activate it.

## Not built yet

- **Editing replies in the app.** A guest who tells you in person can't yet be marked
  yes / no in indy-kitty. The form is the source of truth, and the next sync would
  overwrite an in-app edit, so this needs a "set in app" override first.
- **Removing guests.** A guest deleted from the wedding site stays on the guest list.
- **Token management on mobile.** It's web only for now. The mobile panel shows the
  guests.
