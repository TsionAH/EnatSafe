# Prompt 05 — FastAPI Backend

Read architecture, database/API, privacy, and testing documents.

Implement the smallest useful backend, Priority 2:
- `GET /health`.
- Pydantic request and response schemas from `docs/09_DATABASE_AND_API.md`.
- Synthetic demo profile and contacts, with no phone numbers.
- Support directory endpoint that returns an empty verified list.
- Demo emergency event create, list, and status update, enforcing the transition list.
- Wearable fixture endpoint.
- Leave `POST /api/assistant/interpret` unimplemented unless the owner asks for it. Phrase matching stays in the frontend for the hackathon slice.
- Consistent 4xx errors without stack traces or echoed sensitive input.
- Tests for validation, illegal transitions, and rejected coordinate or phone fields.

Use in-memory synthetic fixtures. Do not seed real organizations, phone numbers, survivor details, or location records. Do not add PostgreSQL unless the owner has said persistence is required. Avoid logging transcripts or free text.

Document environment variables and local run commands. Do not add external notification, speech, map, or emergency integrations.
