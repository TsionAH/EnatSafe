# 03 — Technology Stack

## Preferred stack for the hackathon

### Frontend
- Next.js App Router
- TypeScript with strict mode
- Tailwind CSS
- Semantic HTML and accessible patterns
- Lucide icons

Start with semantic HTML. Add a component library only if a control cannot be made accessible without it, and record that decision in this file.

### Backend
- Python
- FastAPI
- Pydantic schemas
- SQLAlchemy only if persistence is needed within the available time

### Database
- Local synthetic fixtures for the first working slice.
- PostgreSQL only when persisted demo records become necessary.
- Never store actual survivor data, transcripts, or precise coordinates.

### Commands and speech

Typed command input is mandatory.

Browser speech recognition is a candidate, not an approved dependency. The Web Speech API in Chrome and several other browsers uploads microphone audio to the browser vendor. That conflicts with “do not transmit audio”.

**Task 031 owner decision (5 December 2026):** Option 3-style local processing via explicit microphone capture in the browser, then a short-lived multipart upload to the EnatSafe FastAPI `/api/ai/transcribe` endpoint for optional local ASR. Audio is discarded after the request and is never logged or stored. The Web Speech API (browser-vendor upload) remains disabled.

**Task 034 owner decision:** Optional Gemini Live voice via server-side WebSocket proxy (`/api/ai/live`) using `GEMINI_API_KEY`. Requires explicit user consent that audio is sent to Google Gemini. EnatSafe does not persist audio/transcripts. Typed Amharic fallback remains mandatory. Gemini never executes emergency actions.

Typed Amharic/English fallback remains mandatory when ASR/Live is unavailable.

Do not promise background wake-word listening in a normal browser or PWA.

### PWA

An installable PWA is optional. Do not add background sync, push notifications, or a queue that later claims to send alerts. Offline behavior is an honest status message plus any demo state already on the page.

### Location display

- Geolocation API only after the user chooses a feature that needs it and grants permission.
- Show source, timestamp, and accuracy in a local panel when the browser provides them.
- Keep latitude and longitude in page memory only.
- Do not send precise coordinates to the backend, logs, analytics, or a map tile server.
- A map library is not part of the first slice. A later sample map, if approved, must use clearly fake sample coordinates and must be labelled as sample data rather than the user's location.
- Respect tile-provider usage policies if a sample map is added.

### Versions

Versions recorded during project setup on this machine. Do not upgrade the stack for appearance.

- Node.js 22.17.0
- npm 11.7.0
- Next.js 16.5.0
- React 19.3.1
- TypeScript 5.9.3
- Tailwind CSS 4.3.3
- ESLint 10.16.0
- Lucide React 1.87.0
- Python 3.13.4
- FastAPI 0.165.1
- Uvicorn 0.55.0
- Pydantic 2.14.4
- pytest 9.2.0
- Git 2.49.0.windows.1

PostgreSQL is not installed for this slice. `DATABASE_URL` remains an unused placeholder.

## Decision rule

Prefer the simplest technology that creates a working, testable vertical slice. Do not add a service, package, AI model, database, speech vendor, or map SDK merely to make the architecture look sophisticated.

## Environment variables

Create `.env.example` with placeholders only. Never commit `.env` or credentials.

Examples:
- `DATABASE_URL=`
- `NEXT_PUBLIC_API_BASE_URL=`
- `APP_ENV=development`

`DATABASE_URL` stays unused until persistence is in scope. Do not add speech, map, SMS, or emergency-provider credentials.
