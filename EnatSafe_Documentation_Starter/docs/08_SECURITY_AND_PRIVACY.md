# 08 — Security, Privacy & Do No Harm

This document is mandatory reading for every contributor.

## Data rules for hackathon

- Synthetic data only.
- No real survivor names, stories, phone numbers, addresses, recordings, or case details.
- No real incident recording.
- No real police/emergency calls.
- No real SMS or push notifications to external people.
- No real referrals.
- No precise location persisted to the database in the demo.

## Privacy principles

- Data minimization.
- Purpose limitation.
- Explicit permission.
- Clear user-facing status.
- Least privilege.
- Encryption for any future sensitive data.
- Defined retention and deletion policies.
- No advertising trackers or unnecessary analytics.

## Location

- Request location only when the user chooses a feature that needs it.
- Explain why permission is needed.
- Handle denied/unavailable permissions.
- Show timestamp and accuracy if provided by the browser.
- Do not silently track in the background.
- Do not persist precise coordinates in the demo backend.

## Audio and evidence

- No covert or hidden recording.
- No continuous background recording.
- Hackathon version uses synthetic evidence metadata only.
- Any future recording must be explicit, visible, optional, permission-based, securely stored, user-controlled, and reviewed against applicable law.
- Do not promise legal admissibility or absolute security.

## AI safety

- AI may classify a phrase into an allow-listed intent.
- AI cannot directly call services, send alerts, start recording, or share location.
- Deterministic application logic validates all actions.
- Low-confidence or ambiguous intent requires clarification.
- Never infer an emergency from emotion or background sound.

## Threats to consider

- Abuser discovers the app or notifications.
- Phone is shared or monitored.
- Device is lost or compromised.
- False or accidental activation.
- Network failure.
- Location is stale or inaccurate.
- Unauthorized dashboard access.
- Data leakage through logs, screenshots, backups, or analytics.

## Demo disclosure

Display a clear message: “Hackathon demonstration only. Alerts and integrations are simulated. This prototype does not contact emergency services.”
