from app.repositories.support_repository import SupportRepository
from app.schemas.support import SupportDirectoryResponse


class SupportService:
    def __init__(self, repository: SupportRepository) -> None:
        self._repository = repository

    def list_verified_support(self) -> SupportDirectoryResponse:
        organizations = self._repository.list_verified_support()
        return SupportDirectoryResponse(
            organizations=organizations,
            empty_state=(
                "No verified support organizations are available in this "
                "demonstration yet."
            ),
            is_simulated=True,
        )
