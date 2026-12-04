# 10 — Testing Strategy

## Frontend
- Main navigation works.
- Mobile layout works at narrow widths.
- Keyboard navigation and focus are visible.
- Microphone denied => text input remains usable.
- Speech API unavailable => typed fallback works.
- Location denied => app explains and continues without location.
- Simulated statuses are clearly labelled.

## Derash
- Known phrase maps to expected allow-listed intent.
- Unknown phrase maps to `UNKNOWN`.
- Ambiguous phrase never triggers emergency.
- Wake phrase alone never triggers SOS.
- Low-confidence intent asks for clarification.
- LLM output, if added, cannot execute an action directly.

## Emergency workflow
- User confirmation required.
- Event state transitions are valid.
- Cancel/resolve requires explicit action.
- Demo notification never claims real delivery.
- Offline/backend error does not show success.

## Backend
- Schema validation.
- Error responses.
- No sensitive values in logs.
- Demo endpoints return synthetic data.
- Unauthorized access is rejected if authentication is implemented.

## Manual demo test

1. Open the app.
2. Activate Derash.
3. Say/type “I need help.”
4. Confirm the demo workflow.
5. Deny location and verify graceful handling.
6. Repeat with location permission and verify preview.
7. View simulated contact notification.
8. Open call options without placing a call.
9. Resolve the demo event.
10. Verify dashboard uses synthetic records only.

## Definition of done

A feature is done only when it works, has an appropriate test or documented manual test, has clear failure states, and does not violate `docs/08_SECURITY_AND_PRIVACY.md`.
