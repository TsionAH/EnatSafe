from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.repositories.emergency_repository import EmergencyRepository
from app.schemas.emergency import (
    ApiErrorResponse,
    EmergencyEventCreateRequest,
    EmergencyEventListResponse,
    EmergencyEventResponse,
    EmergencyEventStatusPatchRequest,
)
from app.services.emergency_service import DEMO_USER_ID, EmergencyService, EmergencyServiceError

router = APIRouter(prefix="/api/demo/emergency-events", tags=["demo"])

_service = EmergencyService(EmergencyRepository())


@router.post(
    "",
    response_model=EmergencyEventResponse,
    responses={
        400: {"model": ApiErrorResponse},
        409: {"model": ApiErrorResponse},
        422: {"model": ApiErrorResponse},
    },
    summary="Create a demo emergency event",
    description=(
        "Creates HELP_REQUESTED for the fixed demo user when no pending/active "
        "event exists. The single-open-event guarantee uses a process-local "
        "in-memory lock and does not coordinate across multiple workers."
    ),
)
def create_emergency_event(payload: EmergencyEventCreateRequest) -> EmergencyEventResponse | JSONResponse:
    try:
        return _service.create_event(payload)
    except EmergencyServiceError as exc:
        return JSONResponse(
            status_code=exc.http_status,
            content={"error": {"code": exc.code, "message": exc.message}},
        )


@router.get("", response_model=EmergencyEventListResponse)
def list_emergency_events() -> EmergencyEventListResponse:
    return _service.list_events(user_id=DEMO_USER_ID)


@router.patch(
    "/{event_id}/status",
    response_model=EmergencyEventResponse,
    responses={
        400: {"model": ApiErrorResponse},
        404: {"model": ApiErrorResponse},
        409: {"model": ApiErrorResponse},
    },
)
def patch_emergency_event_status(
    event_id: str,
    payload: EmergencyEventStatusPatchRequest,
) -> EmergencyEventResponse | JSONResponse:
    try:
        return _service.patch_event_status(event_id=event_id, payload=payload)
    except EmergencyServiceError as exc:
        return JSONResponse(
            status_code=exc.http_status,
            content={"error": {"code": exc.code, "message": exc.message}},
        )
