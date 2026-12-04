# 08 — Security, Privacy & Do No Harm

This document is mandatory reading for every contributor.

## Data rules for hackathon

- Synthetic data only.
- No real survivor names, stories, phone numbers, addresses, recordings, or case details.
- No real incident recording.
- No real police/emergency calls.
- No real SMS or push notifications to external people.
- No real referrals.
- No precise location persisted, logged, or sent to the backend, analytics, or map tile servers.
- No transcripts persisted or logged.
- No dialable phone numbers in fixtures, screens, or APIs.

## Canonical demo labels

Use these strings for the named moments. Do not paraphrase them into a sentence that implies real delivery.

Global disclosure, shown in onboarding and in the app shell:

“Hackathon demonstration only. Alerts and integrations are simulated. This prototype does not contact emergency services.”

Demo event status, once a simulated event exists:

“Demo alert created — not sent to emergency services.”

Wearable status:

“Simulation — no physical device connected.”

Do not display:
- “Help is on the way.”
- “Police notified.”
- “Alert delivered.”
- “Your contacts have been informed.”
- Any sentence that says emergency services, police, or a real person received a message or location.

## Privacy principles

- Data minimization.
- Purpose limitation.
- Explicit permission.
- Clear user-facing status.
- Least privilege.
- Encryption for any future sensitive data.
- Defined retention and deletion policies before any real personal data is stored. The hackathon store does not keep survivor data, so it does not need a retention period for real cases.
- No advertising trackers or unnecessary analytics.

## Location

- Request location only when the user chooses a feature that needs it.
- Explain why permission is needed.
- Handle denied or unavailable permissions.
- Show timestamp and accuracy if provided by the browser.
- Do not silently track in the background.
- Do not persist precise coordinates in the demo backend.
- Do not put precise coordinates in server requests, logs, or tile URLs.
- A local on-screen preview after permission is allowed.

## Audio and evidence

- No covert or hidden recording.
- No continuous background recording.
- No microphone request until the speech decision in `docs/03_TECHNOLOGY_STACK.md` is resolved.
- Hackathon version uses synthetic evidence metadata only, with no record control.
- Any future recording must be explicit, visible, optional, permission-based, securely stored, user-controlled, and reviewed against applicable law.
- Do not promise legal admissibility or absolute security.
- Do not play a loud alarm or siren by default. A monitored or shared phone can make sound a safety risk.

## AI safety

- The assistant may match a phrase to an allow-listed intent using the table in `docs/05_DERASH_AI_SPECIFICATION.md`.
- It cannot directly call services, send alerts, start recording, or share location.
- Deterministic application logic validates all actions.
- Unlisted or ambiguous intent requires clarification and does not change emergency state.
- Never infer an emergency from emotion or background sound.
- Do not send phrases to an LLM or other third-party classifier.

## Threats to consider

- An abuser discovers the app, a loud alarm, or an on-screen notification.
- The phone is shared or monitored.
- The device is lost or compromised.
- False or accidental activation, including a timer that auto-confirms.
- Network failure.
- Location is stale or inaccurate.
- Unauthorized access to a dashboard that contains sensitive records. The hackathon dashboard must not contain those records.
- Data leakage through logs, screenshots, backups, analytics, speech vendors, or map tiles.

No quick-exit control, app disguise, or app lock is specified yet. Do not invent one while implementing the current screens. The gap is recorded in `docs/DOCUMENTATION_AUDIT.md`.

## Demo disclosure

Display the global disclosure from this document. Repeat the demo-event label whenever a simulated event is on screen.
