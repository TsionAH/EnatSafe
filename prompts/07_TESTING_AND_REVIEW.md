# Prompt 07 — Testing, Security, and Code Review

Review the whole repository against `AGENTS.md`, `docs/08_SECURITY_AND_PRIVACY.md`, and `docs/10_TESTING_STRATEGY.md`.

Tasks:
1. Run frontend lint, type-check, tests, and production build.
2. Run backend tests and static checks.
3. Test mobile responsive layouts.
4. Test text fallback with the microphone off.
5. Test location unavailable, denied, and granted without a network upload.
6. Test unlisted and ambiguous commands.
7. Verify the wake phrase does not trigger SOS.
8. Verify wearable SOS and on-screen SOS wait for confirmation.
9. Verify no real call, SMS, recording, map-tile, speech-vendor, or notification integration exists.
10. Search for secrets, real personal data, invented providers, dialable numbers, and misleading success messages.
11. Check that every simulation uses the canonical labels.
12. Check that the support directory does not invent organizations.
13. Fix issues and rerun tests.

Do not claim tests passed unless they ran. Do not commit or push. Produce a prioritized bug list and final review report.
