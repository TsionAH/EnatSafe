from datetime import UTC, datetime
from threading import Lock
from uuid import uuid4

from app.models.enums import EmergencyEventStatus
from app.models.records import EmergencyEventRecord

# Pending + active statuses occupy the single open-event slot for a demo user.
OCCUPIED_EVENT_STATUSES = {
    EmergencyEventStatus.HELP_REQUESTED,
    EmergencyEventStatus.USER_CONFIRMED,
    EmergencyEventStatus.DEMO_ALERT_CREATED,
    EmergencyEventStatus.LOCATION_PREVIEWED,
    EmergencyEventStatus.DEMO_CONTACT_NOTIFICATION,
}

# Backward-compatible alias used by transition conflict checks.
ACTIVE_EVENT_STATUSES = OCCUPIED_EVENT_STATUSES


class EmergencyRepository:
    """In-memory synthetic emergency events with lock-scoped updates."""

    def __init__(self) -> None:
        self._events: list[EmergencyEventRecord] = []
        self._lock = Lock()

    def create_help_requested_event(
        self,
        user_id: str,
    ) -> tuple[str, EmergencyEventRecord | None]:
        """Create HELP_REQUESTED atomically, or reject if a pending/active event exists."""
        with self._lock:
            occupied = any(
                event.user_id == user_id and event.status in OCCUPIED_EVENT_STATUSES
                for event in self._events
            )
            if occupied:
                return ("occupied_conflict", None)

            event = EmergencyEventRecord(
                id=f"event-{uuid4().hex[:12]}",
                user_id=user_id,
                status=EmergencyEventStatus.HELP_REQUESTED,
                created_at=datetime.now(UTC),
                resolved_at=None,
                is_simulated=True,
            )
            self._events.append(event)
            return ("ok", event)

    def list_events(self, user_id: str) -> list[EmergencyEventRecord]:
        with self._lock:
            return [event for event in self._events if event.user_id == user_id]

    def transition_if_allowed(
        self,
        event_id: str,
        next_status: EmergencyEventStatus,
        allowed_current_statuses: set[EmergencyEventStatus],
        enforce_single_active: bool,
    ) -> tuple[str, EmergencyEventRecord | None]:
        with self._lock:
            target_event: EmergencyEventRecord | None = None
            for event in self._events:
                if event.id == event_id:
                    target_event = event
                    break

            if target_event is None:
                return ("not_found", None)

            if target_event.status not in allowed_current_statuses:
                return ("invalid_transition", target_event)

            if enforce_single_active:
                other_active_exists = any(
                    event.user_id == target_event.user_id
                    and event.id != target_event.id
                    and event.status in OCCUPIED_EVENT_STATUSES
                    for event in self._events
                )
                if other_active_exists:
                    return ("active_conflict", target_event)

            target_event.status = next_status
            if next_status == EmergencyEventStatus.RESOLVED:
                target_event.resolved_at = datetime.now(UTC)
            return ("ok", target_event)
