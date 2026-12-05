from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.env import load_backend_dotenv

# Load untracked backend/.env before AI providers read process environment.
load_backend_dotenv()

from app.api.ai import router as ai_router
from app.api.ai_live import router as ai_live_router
from app.api.demo import router as demo_router
from app.api.emergency_events import router as emergency_events_router
from app.api.emergency_reports import router as emergency_reports_router
from app.api.health import router as health_router
from app.api.location_share import router as location_share_router
from app.api.support import router as support_router

app = FastAPI(
    title="EnatSafe API",
    version="0.1.0",
    description=(
        "Hackathon demonstration only. Alerts and integrations are simulated. "
        "This prototype does not contact emergency services."
    ),
)

# Local frontend origins only. No wildcard and no credentials for the demo API.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:3000",
        "http://localhost:3000",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)

app.include_router(health_router)
app.include_router(demo_router)
app.include_router(emergency_events_router)
app.include_router(emergency_reports_router)
app.include_router(location_share_router)
app.include_router(support_router)
app.include_router(ai_router)
app.include_router(ai_live_router)
