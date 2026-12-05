from fastapi import APIRouter

from app.repositories.demo_repository import DemoRepository
from app.schemas.contacts import DemoContactsResponse
from app.schemas.profile import DemoProfileResponse
from app.schemas.wearable import WearableDemoResponse
from app.services.demo_service import DemoService

router = APIRouter(prefix="/api/demo", tags=["demo"])

_service = DemoService(DemoRepository())


@router.get("/profile", response_model=DemoProfileResponse)
def get_profile() -> DemoProfileResponse:
    """Return one fictional demonstration user."""
    return _service.get_profile()


@router.get("/contacts", response_model=DemoContactsResponse)
def get_contacts() -> DemoContactsResponse:
    """Return fictional trusted contacts without communication details."""
    return _service.list_contacts()


@router.get("/wearable", response_model=WearableDemoResponse)
def get_wearable() -> WearableDemoResponse:
    """Return a synthetic wearable fixture only."""
    return _service.get_wearable()
