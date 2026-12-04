# Prompt 04 — Emergency Workflow

Read `docs/06_EMERGENCY_WORKFLOW.md`, `docs/08_SECURITY_AND_PRIVACY.md`, and `docs/10_TESTING_STRATEGY.md`.

Implement the demo-only emergency state machine:
- Clear user request.
- Confirmation.
- Synthetic event creation.
- Optional permission-based location preview.
- Synthetic trusted-contact notification status.
- Call-options screen that does not place a call.
- Explicit resolve/cancel flow.

All states and UI must say that this is a simulation. Do not send real messages or call any number. Do not say police or responders were notified. Do not persist real location. Handle denied location and offline/backend failure honestly.

Add unit tests for allowed transitions, rejected transitions, cancellation, location denial, and simulated delivery labels.
