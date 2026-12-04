# Prompt 01 — Repository and Project Setup

Read `AGENTS.md`, `README.md`, `docs/02_SYSTEM_ARCHITECTURE.md`, `docs/03_TECHNOLOGY_STACK.md`, and `docs/11_IMPLEMENTATION_ROADMAP.md`.

This is Priority 0 only.

Task:
1. Inspect the current repository and report its structure, Git status, and existing stack.
2. Do not delete or replace existing files.
3. Create or complete the documented frontend and backend skeleton using the agreed stack.
4. Add `.gitignore`, `.env.example`, and clear local setup instructions.
5. Add frontend lint/type-check/test scripts and backend test setup.
6. Add `GET /health` to FastAPI if the backend skeleton is created. Do not add demo product routes in this prompt.
7. Ensure frontend and backend can run locally.
8. Record installed versions and any stack change in `docs/03_TECHNOLOGY_STACK.md` and, if the architecture changed, in `docs/02_SYSTEM_ARCHITECTURE.md`.

Do not implement product features. Do not add a speech-vendor SDK, map SDK, PostgreSQL server, SMS provider, or emergency integration. Do not commit or push.

Acceptance:
- Setup commands are documented and accurate.
- Frontend starts.
- Backend starts and the health route responds, if the backend is included.
- No secrets are committed.
- Tests, lint, and type checks run, or the blockers are reported.
- Versions actually installed are written into the technology-stack document.

Return a concise implementation report and wait.
