# 10 — Testing Strategy

## Frontend
- Main navigation works.
- Mobile layout works at narrow widths.
- Keyboard navigation and focus are visible.
- Speech disabled or microphone denied: text input remains usable, and no listening indicator is shown.
- Location denied: the app explains and continues without location.
- Location granted: coordinates stay on the page and are not posted to the API or a tile URL.
- Simulated statuses use the canonical labels in `docs/08_SECURITY_AND_PRIVACY.md`.
- The support directory shows the empty state and no invented organizations.
- Call options have no `tel:` link and no real emergency number.
- The demo dashboard shows synthetic aggregates only.
- Reduced motion is respected for non-essential animation.
- Listening and emergency status are available to a screen reader when those states exist.

## Derash
- Each approved phrase in `docs/05_DERASH_AI_SPECIFICATION.md` maps to its intent, including case and surrounding whitespace differences.
- “Derash” maps to `OPEN_ASSISTANT` and creates no emergency event.
- Unlisted phrases, including “help”, “SOS”, and unapproved paraphrases, do not enter `HELP_REQUESTED`.
- “I am safe” with no active event does not create or erase an event.
- “I am safe” with an active event asks for confirmation before `RESOLVED`.
- No test depends on an LLM. If a model client appears in the repository, the emergency transition tests must still pass with that client removed.

## Emergency workflow
- `HELP_REQUESTED` does not advance without the confirm control.
- A timer or countdown cannot confirm, notify, or resolve.
- Allowed transitions succeed.
- Rejected transitions leave the status unchanged.
- Cancel reaches `CANCELLED` and does not show a successful notification.
- The wearable button and the on-screen SOS control stop at `HELP_REQUESTED` until confirmation.
- Demo notification copy never claims real delivery.
- Offline and backend errors do not show success.
- Denied location still allows the rest of the simulated flow.

## Backend
- Schema validation.
- Error responses omit stack traces, phrases, coordinates, and phone numbers.
- Demo endpoints return synthetic data and `is_simulated: true`.
- Create event accepts only `HELP_REQUESTED`.
- Illegal status patches fail and do not change stored state.
- Payloads containing latitude, longitude, phone numbers, or audio are rejected.
- `GET /api/support` returns no invented organizations.
- Interpret, if implemented, does not log the phrase and matches the phrase table.
- Unauthorized access is rejected if authentication is later implemented.

## Manual demo test

1. Open the app and read the global simulation disclosure.
2. Activate Derash. Confirm voice input is off unless speech has been approved.
3. Type “Derash” and confirm no emergency event starts.
4. Type “I need help.” Confirm the workflow, and read the demo-event label.
5. Deny location and verify the flow continues without a sent-location claim.
6. Repeat with location permission and verify the preview stays local.
7. View the simulated contact status and confirm it names fictional contacts only.
8. Open call options and confirm no dialer and no real number.
9. Cancel a second event and confirm it does not claim success.
10. Resolve a confirmed demo event only after the resolve confirmation.
11. Open the support directory and verify the empty state.
12. Open the wearable simulator, press SOS, and confirm it waits for confirmation.
13. Verify the dashboard uses synthetic records only.

## Definition of done

A feature is done only when it works, has an appropriate test or documented manual test, has clear failure states, and does not violate `docs/08_SECURITY_AND_PRIVACY.md`.
