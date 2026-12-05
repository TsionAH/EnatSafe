from fastapi import APIRouter

from app.repositories.support_repository import SupportRepository
from app.schemas.support import SupportDirectoryResponse
from app.services.support_service import SupportService

router = APIRouter(tags=["support"])

_service = SupportService(SupportRepository())


@router.get("/api/support", response_model=SupportDirectoryResponse)
def get_support_directory() -> SupportDirectoryResponse:
    """Return verified support organizations only.

    The hackathon prototype intentionally returns an empty verified list.
    """
    return _service.list_verified_support()
