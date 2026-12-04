# EnatSafe — Powered by Derash AI

**Your voice. Your safety. Your connection.**

EnatSafe is a survivor-centred, inclusive safety-access prototype for women and girls in Ethiopia. Derash is its voice-first assistant interface. The project explores accessible emergency workflows, trusted-contact notifications, support-service discovery, and future wearable/basic-phone access.

> **Prototype status:** This repository is a hackathon prototype. Unless explicitly integrated and independently verified, emergency calls, police dispatch, SMS delivery, wearable connectivity, and support-provider referrals are simulations—not real services.

## Start here

1. Read [`AGENTS.md`](AGENTS.md).
2. Read [`docs/00_PROJECT_OVERVIEW.md`](docs/00_PROJECT_OVERVIEW.md).
3. Read [`docs/08_SECURITY_AND_PRIVACY.md`](docs/08_SECURITY_AND_PRIVACY.md).
4. Follow [`prompts/00_MASTER_AGENT_PROMPT.md`](prompts/00_MASTER_AGENT_PROMPT.md).
5. Execute implementation prompts in numerical order.

## Project documentation

See [`docs/`](docs/) for requirements, architecture, UX, Derash, emergency workflows, rural access, privacy, data/API design, testing, roadmap, pitch, and demo scenarios.

## Development approach

- Build a working, clearly labelled demonstration.
- Use synthetic data only.
- Prefer deterministic, allow-listed actions for emergency-related commands.
- Do not claim that an alert was delivered unless the system has a verifiable delivery result.
- Keep simulated integrations visibly labelled.
- Do not make real emergency calls or contact real people during demos.
- Do not collect real survivor information.

## Proposed stack

- Frontend: Next.js, TypeScript, responsive web/PWA experience.
- Backend: FastAPI.
- Database: PostgreSQL when needed; local mock data is acceptable for the first vertical slice.
- Maps: OpenStreetMap-based display or a clearly labelled map placeholder.
- Voice: browser speech capabilities where supported, with typed-command fallback.
- Tests: frontend and backend unit/integration tests.

The stack may be adjusted only after documenting the reason in `docs/02_SYSTEM_ARCHITECTURE.md`.

## Quick start

The project setup prompt will create the actual application structure and installation instructions. Do not assume folders or commands exist until verified.

## Contribution workflow

1. Work on one phase at a time.
2. Inspect the existing repository before editing.
3. Explain the plan and affected files.
4. Implement the smallest complete increment.
5. Run relevant tests, lint, and type checks.
6. Summarize changed files, results, known limitations, and next steps.
7. Ask the repository owner before committing, pushing, deploying, or changing remote configuration.
