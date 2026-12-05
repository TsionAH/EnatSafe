"""In-memory confirmed demo emergency report delivery (hackathon only)."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from threading import Lock
from typing import Literal
from uuid import uuid4

from app.demo_notifications import (
    DemoNotificationRecord,
    create_simulated_notifications,
)
from app.models.enums import EmergencyEventStatus
from app.schemas.emergency import (
    EmergencyEventCreateRequest,
    EmergencyEventStatusPatchRequest,
)
from app.services.demo_singletons import demo_service
from app.services.emergency_service import EmergencyService, EmergencyServiceError

ReportStatus = Literal["ACCEPTED", "REJECTED"]


@dataclass
class EmergencyReportRecord:
    report_id: str
    status: ReportStatus
    created_at: str
    event_id: str | None
    reason: str | None
    is_simulated: bool
    notifications: list[DemoNotificationRecord] = field(default_factory=list)


_lock = Lock()
_reports: dict[str, EmergencyReportRecord] = {}


def clear_emergency_reports_for_tests() -> None:
    with _lock:
        _reports.clear()


def get_emergency_report(report_id: str) -> EmergencyReportRecord | None:
    with _lock:
        return _reports.get(report_id)


def submit_confirmed_demo_report(service: EmergencyService) -> EmergencyReportRecord:
    """
    Advance the demo emergency lifecycle only after explicit confirmation.

    Never accepts GPS coordinates. Never contacts external services.
    Creates simulated per-contact notification records when the report is accepted.
    """
    created_at = datetime.now(timezone.utc).isoformat()
    report_id = f"demorpt_{uuid4().hex[:12]}"

    try:
        created = service.create_event(
            EmergencyEventCreateRequest(
                status=EmergencyEventStatus.HELP_REQUESTED,
                is_simulated=True,
            )
        )
        event_id = created.event.id
        service.patch_event_status(
            event_id,
            EmergencyEventStatusPatchRequest(status=EmergencyEventStatus.USER_CONFIRMED),
        )
        alerted = service.patch_event_status(
            event_id,
            EmergencyEventStatusPatchRequest(
                status=EmergencyEventStatus.DEMO_ALERT_CREATED
            ),
        )
    except EmergencyServiceError as exc:
        record = EmergencyReportRecord(
            report_id=report_id,
            status="REJECTED",
            created_at=created_at,
            event_id=None,
            reason=exc.message,
            is_simulated=True,
            notifications=[],
        )
        with _lock:
            _reports[report_id] = record
        return record

    eligible = demo_service.list_eligible_notification_contacts()
    notifications = create_simulated_notifications(
        report_id=report_id,
        emergency_event_id=alerted.event.id,
        contacts=eligible,
    )

    record = EmergencyReportRecord(
        report_id=report_id,
        status="ACCEPTED",
        created_at=created_at,
        event_id=alerted.event.id,
        reason=None,
        is_simulated=True,
        notifications=notifications,
    )
    with _lock:
        _reports[report_id] = record
    return record
