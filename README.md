# EnatSafe — Powered by Derash AI

**Your voice. Your safety. Your connection.**

EnatSafe is a survivor-centred, inclusive safety-access prototype for women and girls in Ethiopia. Derash is its voice-first assistant interface. The project explores accessible emergency workflows, trusted-contact notifications, support-service discovery, and future wearable/basic-phone access.

> **Prototype status:** This repository is a hackathon prototype. Unless explicitly integrated and independently verified, emergency calls, police dispatch, SMS delivery, wearable connectivity, and support-provider referrals are simulations—not real services.

The hackathon build runs in a smartphone browser. Basic-phone and wearable paths are explained simulations, not working channels.

## Start here

1. Read [`AGENTS.md`](AGENTS.md).
2. Read [`docs/00_PROJECT_OVERVIEW.md`](docs/00_PROJECT_OVERVIEW.md).
3. Read [`docs/08_SECURITY_AND_PRIVACY.md`](docs/08_SECURITY_AND_PRIVACY.md).
4. Read [`docs/DOCUMENTATION_AUDIT.md`](docs/DOCUMENTATION_AUDIT.md) and do not guess answers to its open questions.
5. Follow [`prompts/00_MASTER_AGENT_PROMPT.md`](prompts/00_MASTER_AGENT_PROMPT.md).
6. Execute implementation prompts in numerical order, using the prompt-to-roadmap map in [`docs/11_IMPLEMENTATION_ROADMAP.md`](docs/11_IMPLEMENTATION_ROADMAP.md).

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
- Typed commands must work without speech recognition. Speech capture is waiting on the decision recorded in [`docs/03_TECHNOLOGY_STACK.md`](docs/03_TECHNOLOGY_STACK.md).

## Proposed stack

Details and pending choices are in [`docs/03_TECHNOLOGY_STACK.md`](docs/03_TECHNOLOGY_STACK.md).

- Frontend: Next.js App Router, TypeScript (strict), Tailwind CSS, accessible semantic UI, Lucide icons, responsive web experience. An installable PWA is optional and must not background-sync alerts.
- Backend: FastAPI and Pydantic.
- Database: PostgreSQL only when persistence is needed. Local mock data is the first vertical slice.
- Maps: a local location panel. Do not send real coordinates to a tile server in this prototype.
- Voice: typed commands now. Browser speech only after the owner resolves the audio-upload question.
- Tests: frontend and backend unit/integration tests.

The stack may be adjusted only after documenting the reason in `docs/02_SYSTEM_ARCHITECTURE.md` and `docs/03_TECHNOLOGY_STACK.md`.

## Quick start

The current demo includes a Next.js frontend and a FastAPI backend with health, demo profile/contacts/wearable, empty support directory, emergency-event APIs, demo registration, Amharic Derash Home, `/api/ai/*` adapters, and optional Gemini Live voice (`/api/ai/live`) when `GEMINI_API_KEY` is set server-side. Emergency events and integrations are **simulated**. The prototype does not contact emergency services, send SMS/email, place calls, or notify real people. Typed Amharic chat uses deterministic rules; Live voice requires explicit consent and streams audio to Google Gemini.

### Environment

- **Backend:** Python 3.13+ recommended (project uses a local `.venv` under `backend/`).
- **Frontend:** Node.js with npm (Next.js 16 app in `frontend/`).
- **API base URL:** set `NEXT_PUBLIC_API_BASE_URL` to the backend origin. The default used by the client when unset is `http://127.0.0.1:8000` (see `.env.example`).

Copy `.env.example` to an untracked local env file if you need placeholders:

```text
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

`DATABASE_URL` is unused. Do not add speech, map, SMS, or emergency-provider credentials.

### Backend (`backend/`)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Health check: `http://127.0.0.1:8000/health`

### Frontend (`frontend/`)

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

App: `http://127.0.0.1:3000`

### Implemented demo routes

| Route | Purpose |
| --- | --- |
| `/` | Welcome / disclosure |
| `/home` | Home dashboard (demo profile) |
| `/assistant` | Derash typed phrases |
| `/emergency` | Simulated emergency workflow (Begin → confirm → optional steps) |
| `/location` | Optional on-device location preview |
| `/support` | Support directory (honest empty / verified-only) |
| `/contacts` | Fictional trusted-contact labels |
| `/call-options` | Non-dialable call-options categories |

Major capabilities in this build: exact-phrase Derash matching, emergency event create/status updates against the demo API, refresh recovery of a pending/active event, simulated contact-notice preview, local location preview, and honest API failure messaging.

### Checks

Backend:

```powershell
cd backend
.\.venv\Scripts\python -m compileall app
.\.venv\Scripts\python -m pytest -q
```

Frontend:

```powershell
cd frontend
npm run lint
npm run typecheck
npm test
npm run build
```

## Contribution workflow

1. Work on one phase at a time.
2. Inspect the existing repository before editing.
3. Explain the plan and affected files.
4. Implement the smallest complete increment.
5. Run relevant tests, lint, and type checks.
6. Summarize changed files, results, known limitations, and next steps.
7. Ask the repository owner before committing, pushing, deploying, or changing remote configuration.
