# End-to-end encrypted calendars

> Status: **idea, not started** (noted Dec 2026). The aim is that the server stores people's
> calendars (events, dated lists, plans) without being able to read them. The approach
> would be in the style of Signal: keys live on devices, and shared calendars are
> encrypted for every member's devices.

## Why

Calendars reveal a lot: where someone will be, who they see, their health appointments,
when their home is empty. Today the API, the database and backups can all read them.
End-to-end encryption (E2EE) would mean a server breach, a subpoena or a curious admin
sees only ciphertext.

## Building blocks

| Need | Likely choice | Notes |
|---|---|---|
| Device identity keys + first contact | Signal's **X3DH / PQXDH** key agreement | Each device publishes an identity key and pre-keys. The server only relays them |
| 1:1 sharing | **Double Ratchet** | Gives forward secrecy and recovery after a key leaks |
| Shared calendars (household, couple, trainer and client) | **MLS (RFC 9420)**, or Signal-style sender keys | MLS scales better for groups whose members change, and has IETF-standard libraries (e.g. OpenMLS) |
| Encrypting the content itself | AES-256-GCM / XChaCha20-Poly1305 with per-list content keys | Content keys are wrapped for each member's devices |
| Key backup and new devices | A recovery passphrase, or device-to-device linking with a QR code (as in Signal) | Without this, losing your phone loses your calendar |

**Library licences.** Signal's `libsignal` is AGPL-3.0. Check what that means for this
app before using it. MLS implementations (OpenMLS: MIT) or audited primitives
(libsodium) are alternatives.

## What it would cost the product

E2EE removes the server's ability to *read* the data. Today these features run on the
server:

- **Planning.** Daily plan suggestions, weekly targets, chore rotation and event prep all
  read task titles and dates. These would move to the client, or only titles and notes
  would be encrypted, leaving dates and structure readable as metadata. That's a
  trade-off to decide up front: it leaks *when* but not *what*.
- **Calendar range queries.** `GET /calendar` filters by date on the server. If dates are
  encrypted, the client fetches a wider window and filters locally.
- **Push reminders.** These would need content-free pushes ("You have a reminder") that
  the device decrypts and shows locally.
- **Integrations.** The n8n wedding RSVP sync writes plaintext guests, and Claude ticket
  triage reads report text. Integrations would need their own keys (a "device" for the
  integration), or encrypted lists would be marked as unavailable to integrations.
- **Coaching.** Trainers read client programmes. Sharing becomes an explicit key grant
  to the trainer.
- **Search and the web app.** Search becomes local only. The web app needs a key store
  in the browser (WebCrypto plus IndexedDB), and web E2EE is weaker because the server
  serves the code.

## A possible path

1. **Opt-in.** Start with an "Encrypted" flag on individual lists and events: titles,
   notes and locations are encrypted, dates stay readable. This needs device keys and
   wrapped per-list keys.
2. **Multi-device and recovery.** QR linking and a recovery passphrase.
3. **Group lists over MLS.** Rotate keys whenever members change.
4. **Encrypted dates.** Move planning and calendar computation to the client.
5. **Review.** A security review or audit before calling it E2EE publicly.

Related: [Calendar, Events & Projects](calendar-events.md) ·
[Production-readiness roadmap](production-readiness-roadmap.md).
