from fastapi import APIRouter, HTTPException, Response

from app.schemas.contacts import (
    ContactCreateRequest,
    ContactMutationResponse,
    ContactUpdateRequest,
    DemoContactsResponse,
)
from app.schemas.profile import DemoProfileResponse
from app.schemas.wearable import WearableDemoResponse
from app.services.demo_service import DemoServiceError
from app.services.demo_singletons import demo_service

router = APIRouter(prefix="/api/demo", tags=["demo"])


def _http_error(exc: DemoServiceError, *, not_found_status: int = 404) -> HTTPException:
    status = not_found_status if exc.code == "not_found" else 400
    if exc.code == "active_contact_limit":
        status = 409
    return HTTPException(
        status_code=status,
        detail={"error": {"code": exc.code, "message": exc.message}},
    )


@router.get("/profile", response_model=DemoProfileResponse)
def get_profile() -> DemoProfileResponse:
    """Return one fictional demonstration user."""
    return demo_service.get_profile()


@router.get("/contacts", response_model=DemoContactsResponse)
def get_contacts() -> DemoContactsResponse:
    """Return fictional trusted contacts without communication details."""
    return demo_service.list_contacts()


@router.post("/contacts", response_model=ContactMutationResponse, status_code=201)
def create_contact(payload: ContactCreateRequest) -> ContactMutationResponse:
    """Add a synthetic trusted-contact label (max three active)."""
    try:
        return demo_service.create_contact(payload)
    except DemoServiceError as exc:
        raise _http_error(exc) from exc


@router.patch("/contacts/{contact_id}", response_model=ContactMutationResponse)
def update_contact(
    contact_id: str, payload: ContactUpdateRequest
) -> ContactMutationResponse:
    """Update a synthetic trusted-contact label."""
    try:
        return demo_service.update_contact(contact_id, payload)
    except DemoServiceError as exc:
        raise _http_error(exc) from exc


@router.delete("/contacts/{contact_id}", status_code=204)
def delete_contact(contact_id: str) -> Response:
    """Delete a synthetic trusted-contact label."""
    try:
        demo_service.delete_contact(contact_id)
    except DemoServiceError as exc:
        raise _http_error(exc) from exc
    return Response(status_code=204)


@router.get("/wearable", response_model=WearableDemoResponse)
def get_wearable() -> WearableDemoResponse:
    """Return a synthetic wearable fixture only."""
    return demo_service.get_wearable()
