# 03 — Technology Stack

## Preferred stack for the hackathon

### Frontend
- Next.js App Router
- TypeScript with strict mode
- Tailwind CSS
- Accessible component primitives
- Lucide icons

### Backend
- Python
- FastAPI
- Pydantic schemas
- SQLAlchemy only if persistence is needed within the available time

### Database
- PostgreSQL for persistent demo records.
- Local synthetic fixtures for rapid development.
- Never store actual survivor data.

### Browser capabilities
- Web Speech API only where supported; test target browsers.
- Geolocation API only after user permission.
- Do not promise background wake-word listening in a normal browser/PWA.

### Maps
- OpenStreetMap-compatible map library if setup time permits.
- Otherwise use a static location panel and coordinates clearly marked as demo data.
- Respect tile-provider usage policies.

## Decision rule

Prefer the simplest technology that creates a working, testable vertical slice. Do not add a service, package, AI model, or database merely to make the architecture look sophisticated.

## Environment variables

Create `.env.example` with placeholders only. Never commit `.env` or credentials.

Examples:
- `DATABASE_URL=`
- `NEXT_PUBLIC_API_BASE_URL=`
- `APP_ENV=development`

Do not add real provider credentials for the hackathon demo.
