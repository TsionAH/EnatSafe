# 01 — Product Requirements

## MVP scope

### A. Onboarding
- Choose interface language (English initially; Amharic interface/commands only when reviewed by a fluent speaker).
- Explain microphone and location permissions before requesting them.
- Let the user configure demo trusted contacts using synthetic records.
- Provide privacy and prototype limitations.

### B. Home
- Derash assistant activation control.
- Text input fallback.
- Visible microphone/listening state.
- SOS control with safe confirmation/cancellation.
- Connectivity and location-permission status.

### C. Derash assistant
Initial allow-listed intents:
- `OPEN_ASSISTANT`
- `REQUEST_HELP`
- `SHARE_LOCATION_PREVIEW`
- `SHOW_CALL_OPTIONS`
- `SHOW_TRUSTED_CONTACTS`
- `SHOW_SUPPORT_DIRECTORY`
- `MARK_USER_SAFE` (demo state only)

The phrase “Derash” opens the assistant only. It does not trigger SOS.

### D. Emergency workflow
- Start a simulated emergency event only after a clear user request and confirmation in the demo.
- Obtain location only with permission.
- Show location source, timestamp, and accuracy when available.
- Show a simulated notification to synthetic trusted contacts.
- Show call options as a demo screen; no call is placed.
- Provide a safe cancel/resolve flow.
- Never display “help is on the way” or “police notified” in a simulation.

### E. Support directory
- Categories: healthcare, legal support, psychosocial support, protection services.
- Only show organizations and contact details that have been independently verified.
- If no verified records are available, show an empty state and explain that local verification is required.
- No AI-generated legal or medical advice.

### F. Wearable concept
- Simulated band status: connected/disconnected, battery demo value, SOS button.
- Clearly label “simulation — no physical device connected.”
- Explain Bluetooth-phone relay versus independent cellular wearable.
- Do not claim the simulated band transmits alerts.

### G. Evidence concept
- Demo-only metadata screen using synthetic records.
- No actual audio recording or upload in the hackathon MVP.
- Future recording must be explicit, visible, optional, consent-aware, encrypted, and reviewed for local legal requirements.

### H. Dashboard
- Synthetic demo events only.
- Aggregate counts only where useful.
- No survivor-identifying information.
- No unrestricted access to sensitive details.

## Non-functional requirements

- Responsive mobile-first UI.
- Keyboard accessibility and screen-reader labels.
- Clear error, loading, permission-denied, and offline states.
- No secrets in frontend source.
- Input validation and safe error handling.
- Tests for intent mapping and emergency state transitions.
