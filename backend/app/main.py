from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.demo import router as demo_router
from app.api.emergency_events import router as emergency_events_router
from app.api.health import router as health_router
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
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
)

app.include_router(health_router)
app.include_router(demo_router)
app.include_router(emergency_events_router)
app.include_router(support_router)
