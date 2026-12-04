from fastapi import FastAPI

from app.api.health import router as health_router

app = FastAPI(
    title="EnatSafe API",
    version="0.1.0",
    description=(
        "Hackathon demonstration only. Alerts and integrations are simulated. "
        "This prototype does not contact emergency services."
    ),
)

app.include_router(health_router)
