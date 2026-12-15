# Child accounts: legal and design questions (future)

**Status:** open questions, nothing built. The [family persona](../development/personas.md#3-the-brennan-family)
seeds children as ordinary accounts so the family dashboard can be designed;
before any child-specific feature ships (or a child signs up for real), work
through this list with legal advice. Nothing here is legal advice.

Related: [Web dashboard](../features/web-dashboard.md) · [Encrypted calendars](encrypted-calendars.md)

---

## Why it matters

The family persona has parents managing children's schedules (music lessons,
sports training, homework, chores). The moment a child has their **own login**,
the app processes a child's personal data, and several regimes apply. A parent
listing "Mia: piano Tuesday 16:00" on *their own* account is much lower risk
than Mia holding an account.

## Regimes to assess

| Regime | Where | Key point for us |
|---|---|---|
| **GDPR Art. 8** | EU | Under the age of digital consent, an information-society service needs **verifiable parental consent**. Age varies by country: **16 in the Netherlands** (UAVG), 13–16 elsewhere. User and server are in NL/DE. |
| **UK Age Appropriate Design Code** (Children's Code) | UK | 15 standards for services *likely to be accessed* by under-18s: high-privacy defaults, data minimisation, no nudge techniques, geolocation off, parental-controls transparency, DPIA required. |
| **COPPA** | US | Under 13: verifiable parental consent, parental review/deletion rights, data-retention limits. Applies if the service targets or knowingly has US children. |
| **DSA Art. 28** | EU | Platforms accessible to minors must ensure a high level of privacy, safety and security; no profiling-based ads. |
| **App stores** | Apple / Google | "Kids" category has extra rules (no third-party analytics/ads, parental gates). A general-audience app that allows child accounts may be asked about it in review. Google Play Families policy if children are a target audience. |

## Questions to answer before building

1. **Do children log in at all?** Options, lowest risk first:
   - *A. Profiles, no login:* children are named people on the parent's account
     (like guests on a guest list). No child data subject logs in. Likely enough
     for the family dashboard.
   - *B. Supervised accounts:* parent creates the child account, consents, can
     view/delete everything; child sees a reduced app.
   - *C. Independent teen accounts* (16+ in NL): normal accounts, joined to the family group.
2. **Age gate:** do we ask date of birth at signup? Self-declaration is the minimum;
   GDPR expects "reasonable efforts" to verify parental consent.
3. **Separate build?** A separate "kids" app is only needed if we want the Kids
   category. A supervised mode in the same app (option B) is the usual route.
   Decision deferred until A is validated.
4. **Wording:** avoid "monitor", "track" for children in copy. Prefer "family
   schedule", "plan together". Homework *checks* are framed as a parent's task,
   not surveillance of the child.
5. **Defaults for any child data:** private by default, no contact discovery
   (`ContactSyncScreen`, phone-hash matching off), no public invite links, no push
   at night, no streak/pressure mechanics.
6. **Retention and deletion:** parent can export and delete the child's data;
   child data removed when the family group is left.
7. **DPIA:** required under the Children's Code and advisable under GDPR before launch.

## Design implications already taken

- The seed uses option **A-like** data on normal accounts (teenagers 16+ only hold
  accounts in a real deployment; younger children are only seeded for design).
- Parents are **group admins** on a `family` group; nothing child-specific exists
  in the schema yet.
