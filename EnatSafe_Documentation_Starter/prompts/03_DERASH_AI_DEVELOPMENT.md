# Prompt 03 — Derash Voice and Intent Module

Read `docs/05_DERASH_AI_SPECIFICATION.md` and `docs/08_SECURITY_AND_PRIVACY.md`.

Implement a small, testable Derash interaction module:
1. Explicit user activation.
2. Visible listening state.
3. Browser speech recognition only when supported.
4. Typed input fallback.
5. Deterministic phrase-to-intent mapping.
6. Confidence/ambiguity handling.
7. Allow-listed structured intents.
8. Confirmation before simulated emergency workflow.

Wake phrase must only open the assistant. It must never trigger SOS.
Do not implement always-on background microphone capture.
Do not send audio to a server.
Do not allow an LLM to execute actions.
If an LLM is proposed, explain why deterministic mapping is insufficient and keep it out of action execution.

Add tests for known phrases, unknown phrases, ambiguous phrases, unsupported speech API, and denied microphone permission. Do not claim multilingual support without reviewed phrase tests.
