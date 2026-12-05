from fastapi import status

from app.models.enums import EmergencyEventStatus
from app.models.records import EmergencyEventRecord
from app.repositories.emergency_repository import EmergencyRepository
from app.schemas.emergency import (
    EmergencyEventCreateRequest,
    EmergencyEventListResponse,
    EmergencyEventResponse,
    EmergencyEventSchema,
    EmergencyEventStatusPatchRequest,
)

TRANSITIONS: dict[EmergencyEventStatus, set[EmergencyEventStatus]] = {
    EmergencyEventStatus.HELP_REQUESTED: {
        EmergencyEventStatus.USER_CONFIRMED,
        EmergencyEventStatus.CANCELLED,
    },
    EmergencyEventStatus.USER_CONFIRMED: {
        EmergencyEventStatus.DEMO_ALERT_CREATED,
        EmergencyEventStatus.CANCELLED,
    },
    EmergencyEventStatus.DEMO_ALERT_CREATED: {
        EmergencyEventStatus.LOCATION_PREVIEWED,
        EmergencyEventStatus.DEMO_CONTACT_NOTIFICATION,
        EmergencyEventStatus.RESOLVED,
        EmergencyEventStatus.CANCELLED,
    },
    EmergencyEventStatus.LOCATION_PREVIEWED: {
        EmergencyEventStatus.DEMO_CONTACT_NOTIFICATION,
        EmergencyEventStatus.RESOLVED,
        EmergencyEventStatus.CANCELLED,
    },
    EmergencyEventStatus.DEMO_CONTACT_NOTIFICATION: {
        EmergencyEventStatus.RESOLVED,
        EmergencyEventStatus.CANCELLED,
    },
    EmergencyEventStatus.RESOLVED: set(),
    EmergencyEventStatus.CANCELLED: set(),
}

ACTIVE_STATUS_TARGETS = {
    EmergencyEventStatus.USER_CONFIRMED,
    EmergencyEventStatus.DEMO_ALERT_CREATED,
    EmergencyEventStatus.LOCATION_PREVIEWED,
    EmergencyEventStatus.DEMO_CONTACT_NOTIFICATION,
}

OCCUPIED_EVENT_CONFLICT_MESSAGE = (
    "Only one pending or active emergency event is allowed at a time."
)

DEMO_USER_ID = "demo-user-1"


class EmergencyServiceError(Exception):
    def __init__(self, http_status: int, code: str, message: str) -> None:
        super().__init__(message)
        self.http_status = http_status
        self.code = code
        self.message = message


class EmergencyService:
    def __init__(self, repository: EmergencyRepository) -> None:
        self._repository = repository

    def create_event(self, payload: EmergencyEventCreateRequest) -> EmergencyEventResponse:
        """Create the demo user's single pending HELP_REQUESTED event.

        The one-open-event rule is enforced with a process-local in-memory lock in
        the repository. It does not provide distributed coordination across
        multiple server workers or instances.
        """
        # Payload validates status/is_simulated; ownership is fixed to the demo user.
        _ = payload
        result, event = self._repository.create_help_requested_event(user_id=DEMO_USER_ID)
        if result == "occupied_conflict" or event is None:
            raise EmergencyServiceError(
                http_status=status.HTTP_409_CONFLICT,
                code="active_event_conflict",
                message=OCCUPIED_EVENT_CONFLICT_MESSAGE,
            )
        return EmergencyEventResponse(event=self._to_schema(event), is_simulated=True)

    def list_events(self, user_id: str) -> EmergencyEventListResponse:
        records = self._repository.list_events(user_id=user_id)
        return EmergencyEventListResponse(
            events=[self._to_schema(record) for record in records],
            is_simulated=True,
        )

    def patch_event_status(
        self,
        event_id: str,
        payload: EmergencyEventStatusPatchRequest,
    ) -> EmergencyEventResponse:
        next_status = payload.status
        allowed_previous = {
            status_value
            for status_value, allowed_next in TRANSITIONS.items()
            if next_status in allowed_next
        }

        if not allowed_previous:
            raise EmergencyServiceError(
                http_status=status.HTTP_400_BAD_REQUEST,
                code="invalid_transition",
                message="That status change is not allowed.",
            )

        result, event = self._repository.transition_if_allowed(
            event_id=event_id,
            next_status=next_status,
            allowed_current_statuses=allowed_previous,
            enforce_single_active=next_status in ACTIVE_STATUS_TARGETS,
        )

        if result == "not_found":
            raise EmergencyServiceError(
                http_status=status.HTTP_404_NOT_FOUND,
                code="event_not_found",
                message="The requested event does not exist.",
            )
        if result == "invalid_transition":
            raise EmergencyServiceError(
                http_status=status.HTTP_409_CONFLICT,
                code="invalid_transition",
                message="That status change is not allowed.",
            )
        if result == "active_conflict":
            raise EmergencyServiceError(
                http_status=status.HTTP_409_CONFLICT,
                code="active_event_conflict",
                message=OCCUPIED_EVENT_CONFLICT_MESSAGE,
            )

        if event is None:
            raise EmergencyServiceError(
                http_status=status.HTTP_500_INTERNAL_SERVER_ERROR,
                code="internal_error",
                message="Unexpected state transition failure.",
            )
        return EmergencyEventResponse(event=self._to_schema(event), is_simulated=True)

    @staticmethod
    def _to_schema(record: EmergencyEventRecord) -> EmergencyEventSchema:
        return EmergencyEventSchema(
            id=record.id,
            user_id=record.user_id,
            status=record.status,
            created_at=record.created_at,
            resolved_at=record.resolved_at,
            is_simulated=record.is_simulated,
        )
