# Prompt 04 — Emergency Workflow

Read `docs/06_EMERGENCY_WORKFLOW.md`, `docs/08_SECURITY_AND_PRIVACY.md`, and `docs/10_TESTING_STRATEGY.md`.

Implement the demo-only emergency state machine:
- Clear user request, reaching `HELP_REQUESTED` only.
- Explicit confirm control, with no countdown.
- Synthetic event creation after confirmation.
- Optional permission-based local location preview.
- Synthetic trusted-contact status with fictional display names and no phone numbers.
- Call-options screen that does not place a call.
- Explicit resolve confirmation and an explicit cancel path to `CANCELLED`.

All states and UI must say that this is a simulation, using the canonical labels. Do not send real messages or call any number. Do not say police or responders were notified. Do not persist real location. Handle denied location and offline/backend failure honestly.

The on-screen SOS control uses this machine. Do not special-case it into an immediate alert.

Add unit tests for allowed transitions, rejected transitions, cancellation, location denial, and simulated delivery labels.
