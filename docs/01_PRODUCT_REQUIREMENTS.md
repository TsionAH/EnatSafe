# 01 — Product Requirements

## MVP scope

### A. Onboarding
- English is the only shipped interface language. Do not present Amharic as available until a fluent speaker has reviewed the copy and commands.
- Explain microphone and location permissions before requesting them. Do not request the microphone until speech recognition is approved in `docs/03_TECHNOLOGY_STACK.md`.
- Let the user configure demo trusted contacts as fictional session records: display name and relationship label only. Do not collect phone numbers.
- Show the privacy summary and the canonical prototype disclosure from `docs/08_SECURITY_AND_PRIVACY.md`.

### B. Home
- Derash assistant activation control.
- Text input fallback, usable when speech is unavailable or not approved.
- Visible microphone/listening state. When audio is not being captured, the control must say that voice input is off.
- SOS control that opens confirmation. It does not create an event by itself.
- Connectivity and location-permission status.

### C. Derash assistant
Initial allow-listed intents:
- `OPEN_ASSISTANT`
- `REQUEST_HELP`
- `SHARE_LOCATION_PREVIEW` — local preview only; it does not send location anywhere
- `SHOW_CALL_OPTIONS` — non-dialable explanation screen
- `SHOW_TRUSTED_CONTACTS`
- `SHOW_SUPPORT_DIRECTORY`
- `MARK_USER_SAFE` (demo state only, after its own confirmation)
- `UNKNOWN`

The phrase “Derash” opens the assistant only. It does not trigger SOS.

Unlisted phrases, including partial words such as “help” or “SOS”, do not start the emergency workflow. Ask the user to repeat an approved phrase or use the on-screen controls.

### D. Emergency workflow
- Start a simulated emergency event only after a clear user request and an explicit confirm control. No countdown may confirm on the user's behalf.
- The same rule applies to the on-screen SOS control and the simulated wearable button.
- Obtain location only with permission, and only as an on-screen preview.
- Show location source, timestamp, and accuracy when available.
- Keep coordinates in page memory only.
- Show a simulated notification to synthetic trusted contacts, with no phone numbers and no claim that a message left the device.
- Show call options as a non-dialable demo screen. No `tel:` link, no real emergency number, and no call is placed.
- Provide a safe cancel/resolve flow.
- Never display “help is on the way”, “police notified”, “alert delivered”, or “your contacts have been informed” in a simulation.
- Use the event label in `docs/08_SECURITY_AND_PRIVACY.md`.

### E. Support directory
- Categories: healthcare, legal support, psychosocial support, protection services.
- Only show organizations and contact details that have been independently verified.
- If no verified records are available, show an empty state and explain that local verification is required.
- Do not seed invented organizations, phone numbers, logos, or partner claims.
- No AI-generated legal or medical advice.

### F. Wearable concept
- Simulated band status: connected/disconnected, battery demo value, SOS button.
- Clearly label “Simulation — no physical device connected.”
- The simulated SOS button enters `HELP_REQUESTED` and waits for confirmation. It does not create a demo alert by itself.
- Explain Bluetooth-phone relay versus independent cellular wearable.
- Do not claim the simulated band transmits alerts.

### G. Evidence concept
- Demo-only metadata screen using synthetic records.
- No record control, audio capture, audio upload, or file storage in the hackathon MVP.
- Future recording must be explicit, visible, optional, consent-aware, encrypted, and reviewed for local legal requirements.

### H. Basic-phone concept
- An explanation screen for a future USSD/SMS path.
- Label it as not a live service.
- This screen is scheduled with the inclusion work in `docs/11_IMPLEMENTATION_ROADMAP.md`, not the first vertical slice.

### I. Dashboard
- A synthetic demo dashboard of aggregate demo events.
- Not an administrator console and not a support-organization portal.
- Synthetic demo events only.
- Aggregate counts only where useful.
- No survivor-identifying information and no precise coordinates.
- No authentication in the hackathon build, because the view must not contain sensitive records. Authentication is required before any non-demo deployment.

## Non-functional requirements

- Responsive mobile-first UI.
- Keyboard accessibility and screen-reader labels, including the listening state.
- Clear error, loading, permission-denied, and offline states.
- No secrets in frontend source.
- Input validation and safe error handling.
- Tests for intent mapping and emergency state transitions.
