# n8n setup

Gets the two n8n workflows running and tested:

- **Wedding RSVPs → guest list** (`integrations/n8n/wedding-rsvp-sync.workflow.json`):
  [Guest lists](../features/guest-lists.md). It doesn't use Claude.
- **Bug report triage** (`integrations/n8n/ticket-triage.workflow.json`):
  [Bug reports](../features/bug-reports.md). It needs a Claude API key.

## Choosing where n8n runs

| Option | Cost | Good for |
|---|---|---|
| **Self-host on the Hetzner server** (Community Edition) | Free: the server is already paid for | Running permanently. The wedding webhook needs a public URL, which this gives |
| **n8n Cloud trial** | Free trial, no card; 1,000 executions | Trying it out, or a screenshot of your first workflow. It stops when the trial ends |
| **Your laptop** (Docker) | Free | Testing against a local backend. Not reachable by the wedding site's webhook |

n8n Cloud has no permanent free plan; the cheapest paid plan is Starter. Check
[n8n.io/pricing](https://n8n.io/pricing/) for current terms. The self-hosted Community
Edition is free.

You don't need Claude API credit for any of this:

- The RSVP workflow doesn't use Claude.
- For tickets, leave the triage workflow inactive and ask Claude Code to "check the
  tickets" instead ([playbook](ticket-triage.md)).

## 1. Deploy the backend first

The workflows call endpoints that only exist once these branches are merged and deployed:

- `feat/simple-today` → `feat/guest-list-rsvp` (guest lists, integration tokens);
- `feat/bug-reports` (tickets and triage).

To check, `curl -i https://api.mullark.ie/api/integrations/guests -X PUT` should answer
`401 Integration token required`, not `404`.

## 2a. Self-host on the Hetzner server (recommended)

Run n8n in Docker, bound to localhost, with nginx in front (as for the wedding site).
Docker keeps n8n's Node version (24+) separate from the one indy-kitty runs on.

1. **DNS.** Add an `A` record for `n8n.mullark.ie` pointing to the server.
2. **Docker.** On the server, run `apt install -y docker.io` if `docker -v` fails.
3. **Start n8n:**

   ```bash
   mkdir -p /var/lib/n8n && chown 1000:1000 /var/lib/n8n
   docker run -d --name n8n --restart unless-stopped \
     -p 127.0.0.1:5678:5678 \
     -v /var/lib/n8n:/home/node/.n8n \
     -e N8N_HOST=n8n.mullark.ie -e N8N_PROTOCOL=https \
     -e WEBHOOK_URL=https://n8n.mullark.ie/ \
     -e GENERIC_TIMEZONE=Europe/Amsterdam \
     -e N8N_ENCRYPTION_KEY="$(openssl rand -hex 32)" \
     n8nio/n8n:2.49.2
   ```

   Then save the encryption key in your password manager. Run `docker inspect n8n | grep N8N_ENCRYPTION_KEY`
   to see it. Without it, stored credentials can't be decrypted after a reinstall.
4. **nginx.** Copy the wedding site's server block to
   `/etc/nginx/sites-available/n8n` and make these changes:
   - set `server_name n8n.mullark.ie`;
   - point `proxy_pass` at `http://127.0.0.1:5678`;
   - add WebSocket headers, which the editor needs:

     ```
     proxy_http_version 1.1;
     proxy_set_header Upgrade $http_upgrade;
     proxy_set_header Connection "upgrade";
     ```

   Then enable the site, reload nginx and get a certificate:
   `certbot --nginx -d n8n.mullark.ie --redirect`.
5. **Create the owner account.** Open `https://n8n.mullark.ie` and create the owner
   account. n8n's own login protects the editor.

n8n uses a few hundred MB of RAM. Check `free -h` on the server first.

## 2b. Or: n8n Cloud trial

Sign up at [app.n8n.cloud/register](https://app.n8n.cloud/register). Everything below is
the same, except that your webhook URL is `https://<you>.app.n8n.cloud/webhook/wedding-rsvp`.

## 3. The RSVP workflow

1. **Get a guest-list token.** In indy-kitty on the web, open the wedding event, click
   **Add → List → Guest list**, then open the guest list. Under **Connect an RSVP form**, click
   **Create token** and copy it.
2. **Configure the wedding site.** On the server, add these to `/var/www/wedding/.env`,
   then run `pm2 restart wedding`:

   ```bash
   INTEGRATION_TOKEN=<openssl rand -hex 32>
   RSVP_WEBHOOK_URL=https://n8n.mullark.ie/webhook/wedding-rsvp
   RSVP_WEBHOOK_SECRET=<openssl rand -hex 32>
   ```

   The site needs the updated `server/` files from `../wedding-site`; deploy with
   `./deploy/deploy.sh`.
3. **Build your copy of the workflow.** The committed one has a placeholder site URL:

   ```bash
   WEDDING_SITE_URL=https://<your wedding domain> OUT=/tmp/rsvp.json node integrations/n8n/buildWorkflow.js
   ```

4. **Import it.** In n8n, go to **Workflows → Import from file** and pick `/tmp/rsvp.json`.
   Then open each HTTP or Webhook node and create its **Header Auth** credential:

   | Credential | Name | Value |
   |---|---|---|
   | Wedding site webhook secret | `X-Wedding-Secret` | `RSVP_WEBHOOK_SECRET` |
   | Wedding site integration token | `Authorization` | `Bearer <INTEGRATION_TOKEN>` |
   | indy-kitty guest list token | `Authorization` | `Bearer ikt_…` from step 1 |

5. **Test it.** Run it once before activating; see "Testing" below.
6. **Turn it on.** Toggle the workflow **Active**.

## 4. The ticket triage workflow (optional, uses Claude API credit)

Skip this to keep triage free: use Claude Code with the [playbook](ticket-triage.md).

1. **Create a triage token** on the server:
   `cd /path/to/backend && node src/scripts/triageToken.js create --email <your admin email> --name "n8n triage"`.
2. **Get an Anthropic API key** at [platform.claude.com](https://platform.claude.com). API
   use is prepaid credit, separate from a Claude subscription. Set a low monthly spend
   limit in the Console.
3. **Create a GitHub token** (optional, needed for the issue → PR step): a fine-grained
   personal access token for this repo only, with **Issues: read and write**.
4. **Build and import the workflow:**
   - Build it with
     `GITHUB_REPO=<owner>/<repo> OUT=/tmp/triage.json node integrations/n8n/buildTicketTriage.js`.
   - Import `/tmp/triage.json`.
   - Create the Header Auth credentials:
     - *indy-kitty triage token*: `Authorization` → `Bearer ikt_…`
     - *Anthropic API key*: `x-api-key` → the key
     - *GitHub issues token*: `Authorization` → `Bearer github_pat_…`
   - If you don't want GitHub issues, delete the last two nodes.
5. **Set up the GitHub fix step (optional).** In the GitHub repo, go to **Settings →
   Secrets and variables → Actions** and add:
   - `ANTHROPIC_API_KEY`, or `CLAUDE_CODE_OAUTH_TOKEN` (run `claude setup-token`; it uses a
     Claude Pro/Max plan);
   - `TRIAGE_TOKEN`.

   Also create a `ticket-fix` label. Protect `master` so PRs need your approval.
6. **Turn it on.** Toggle the workflow **Active**. It runs every 15 minutes.

## Testing

### Automated (no services needed)

```bash
npm run test:integrations   # runs the workflows' Code nodes and the triage CLI against fixtures
cd backend && npx jest       # API, auth, upsert and triage rules
```

### RSVPs, end to end

1. **Full sync.** In n8n, open the workflow and run **Execute workflow** from the
   **Every hour** trigger.
   - In **Executions**, "Upsert into indy-kitty" should answer
     `{ received: N, created: N, … }`.
   - In indy-kitty, open the wedding event and check that the **Guest list** shows
     everyone as Unanswered.
2. **Live RSVP.** RSVP on the wedding site as one of the guests.
   - Within a few seconds a new execution appears, started by **RSVP saved**.
   - The panel shows that guest's answer, day-after and dietary note.
3. **Repeat sync.** Run the full sync again. It should report `unchanged: N` and write
   nothing.
4. **Revoke check.** Revoke the token on the guest list page. The next execution should
   fail with `401`. Create a new token and update the credential.

### Tickets, free path (Claude Code)

1. **File a report.** In the app, go to **Report a bug**, write anything and send it. Note
   the ticket number.
2. **Triage it here.** In Claude Code, say "check the tickets". It lists, claims and
   assesses each ticket, and reports back.
3. **See the result.** Look at **Admin → Bug reports** on the web, or check the ticket's
   status in `GET /tickets/mine`.

### Tickets, automated path

1. **File and run.** File a report, then in n8n run **Execute workflow** on the triage
   workflow.
2. **Check the steps.** Open the execution and check these nodes:
   - "Ask Claude" returned JSON with a verdict;
   - "Record assessment" returned the ticket with that status;
   - for a valid ticket, "Open GitHub issue" returned an issue.
3. **Check the PR.** With the Action secrets set, the issue starts the **Ticket fix**
   workflow under the repo's Actions tab. It ends with either a PR for you to review or a
   comment explaining why there's no bug.

### Locally, against a dev backend

Run the backend (`cd backend && npm run dev`, port 5000) and n8n, either in Docker:

```bash
docker run -it --rm -p 5678:5678 -v n8n_local:/home/node/.n8n n8nio/n8n:2.49.2
```

Or without Docker. n8n 2.x needs Node 24:

```bash
nvm use 24 && npx n8n@2.49.2
```

Open `http://localhost:5678` to use the editor.

With Docker, build the workflows with `INDY_KITTY_API_URL=http://host.docker.internal:5000/api`
so the container can reach your machine. Without Docker, use `http://localhost:5000/api`.
In the editor, **Execute workflow** runs a workflow from its schedule trigger. The
`n8n execute` CLI can't, because it needs a manual trigger. The wedding site can run locally too (see its README)
at `WEDDING_SITE_URL=http://host.docker.internal:3000` (or `http://localhost:3000` without Docker). Its webhook can then point to
`http://localhost:5678/webhook/wedding-rsvp`.
