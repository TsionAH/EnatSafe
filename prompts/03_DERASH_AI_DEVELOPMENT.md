# Prompt 03 — Derash Intent Module

Read `docs/05_DERASH_AI_SPECIFICATION.md`, `docs/03_TECHNOLOGY_STACK.md`, and `docs/08_SECURITY_AND_PRIVACY.md`.

Implement the deterministic Derash matcher:
1. Explicit user activation for the assistant session.
2. Typed input as the working path.
3. The approved phrase table, with case and whitespace normalization only.
4. Allow-listed structured intents.
5. Unlisted phrases return `UNKNOWN` or a clarification prompt and do not change emergency state.
6. Confirmation before any simulated emergency event is created.

Wake phrase must only open the assistant. It must never trigger SOS.

Do not request the microphone. Do not enable the Web Speech API. Do not add a cloud speech SDK. Do not send text to an LLM or other classifier. Do not send phrases to the backend unless `POST /api/assistant/interpret` is added later under the logging rules in `docs/09_DATABASE_AND_API.md`.

If speech recognition is still an open question, leave voice capture unimplemented and say so in the task report.

Add tests for every approved phrase, for unlisted phrases, for the wake phrase, and for text input with speech disabled. Do not claim multilingual support.
