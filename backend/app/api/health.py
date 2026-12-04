from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
def health() -> dict[str, str]:
    """Report that the demonstration API process is running.

    This route does not create alerts, send messages, or contact services.
    """
    return {
        "status": "ok",
        "service": "enatsafe-api",
        "mode": "demonstration",
    }
