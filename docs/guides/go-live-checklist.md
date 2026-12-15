# Go-live checklist: guest lists, bug reports, n8n

Manual steps to put the Dec 2026 work live:

- [guest lists](../features/guest-lists.md);
- [bug reports and triage](../features/bug-reports.md), including the Support Tickets list;
- the two n8n workflows.

Detail for the n8n steps is in [n8n setup](n8n-setup.md). Run the server commands from
`backend/` on the server.

## 1. Ship the code

1. **Merge the PRs in order.** Each branch builds on the previous one:
   `feat/ux-screenshot-polish` → `feat/simple-today` → `feat/guest-list-rsvp` →
   `feat/bug-reports`.
2. **Deploy.** Deploy the backend and web, and build the mobile app.
3. **Check the deploy.** `curl -i -X PUT https://api.mullark.ie/api/integrations/guests`
   should answer **401**, not 404.

## 2. Support Tickets list

1. **Dry run:**
   `node src/scripts/supportTicketsList.js --email <admin email> --parent "<project list name>"`
2. **Write it:** run the same command again with `--apply`.

Every bug report now also appears as a task on that list.

## 3. Free ticket triage (Claude Code)

1. **Create a token** on the server:
   `node src/scripts/triageToken.js create --email <admin email> --name "Claude Code triage"`.
   Copy the token it prints.
2. **Save it on your laptop.** Don't paste it into a chat:

   ```bash
   mkdir -p ~/.config/indy-kitty
   pbpaste > ~/.config/indy-kitty/triage-token
   chmod 600 ~/.config/indy-kitty/triage-token
   ```

3. **Test it:**
   1. Send a report from **Report a bug** in the app.
   2. Check it appears on the Support Tickets list.
   3. In Claude Code, say "check the tickets" ([playbook](ticket-triage.md)).

## 4. Wedding RSVPs through n8n

1. **Deploy the wedding site.** In the wedding site's folder, run `./deploy/deploy.sh`.
2. **Get a guest-list token.** On the web, open the wedding event and click **Add a guest
   list**. Open the guest list, click **Create token**, and copy it.
3. **Host n8n** ([n8n setup §2a](n8n-setup.md#2a-self-host-on-the-hetzner-server-recommended)):
   1. Add a DNS record for `n8n.mullark.ie`.
   2. Start n8n in Docker, and save its encryption key.
   3. Add an nginx site and a certbot certificate.
   4. Create the owner account.

   Or use the n8n Cloud trial (no card). It's fine for a screenshot.
4. **Configure the wedding site.** On the server, add these to its `.env`, then run
   `pm2 restart wedding`:
   - `INTEGRATION_TOKEN`
   - `RSVP_WEBHOOK_URL=https://n8n.mullark.ie/webhook/wedding-rsvp`
   - `RSVP_WEBHOOK_SECRET`

   Make the two random values with `openssl rand -hex 32`.
5. **Build your copy of the workflow:**
   `WEDDING_SITE_URL=https://<wedding domain> OUT=/tmp/rsvp.json node integrations/n8n/buildWorkflow.js`
6. **Set it up in n8n:**
   1. Import `/tmp/rsvp.json`.
   2. Create its three Header Auth credentials:

      | Credential | Header | Value |
      |---|---|---|
      | Wedding site webhook secret | `X-Wedding-Secret` | `RSVP_WEBHOOK_SECRET` |
      | Wedding site integration token | `Authorization` | `Bearer <INTEGRATION_TOKEN>` |
      | indy-kitty guest list token | `Authorization` | `Bearer ikt_…` (step 2) |

   3. Click **Execute workflow**. Every guest should show as Unanswered.
   4. Publish the workflow.
7. **Test it.** RSVP as a guest. The reply should appear on the event's guest list within
   seconds.

## 5. Automated triage (optional, costs money)

1. **Anthropic API key.** Create one and set a low monthly spend limit.
2. **GitHub token.** A fine-grained token with **Issues: read and write**, for this repo
   only.
3. **Triage token.** Create another with `triageToken.js`, named "n8n triage".
4. **The workflow.**
   1. Build it with
      `GITHUB_REPO=<owner>/<repo> OUT=/tmp/triage.json node integrations/n8n/buildTicketTriage.js`.
   2. Import it and add its three credentials.
   3. Publish it.
5. **The GitHub repo.**
   1. Add the secrets `ANTHROPIC_API_KEY` (or `CLAUDE_CODE_OAUTH_TOKEN` from
      `claude setup-token`) and `TRIAGE_TOKEN`.
   2. Create a `ticket-fix` label.
   3. Protect `master` so PRs need approval.
   4. Keep the repo private, since reports become GitHub issues.
