"""Demo-only confirmed emergency report delivery endpoints."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.demo_emergency_report import get_emergency_report, submit_confirmed_demo_report
from app.demo_notifications import DemoNotificationRecord
from app.schemas.emergency_report import (
    EmergencyReportCreateRequest,
    EmergencyReportResponse,
    SimulatedNotificationSchema,
)
from app.services.demo_singletons import emergency_service

router = APIRouter(prefix="/api/demo/emergency-reports", tags=["demo-emergency-reports"])


def _notification_schema(record: DemoNotificationRecord) -> SimulatedNotificationSchema:
    return SimulatedNotificationSchema(
        id=record.id,
        emergency_event_id=record.emergency_event_id,
        report_id=record.report_id,
        trusted_contact_id=record.trusted_contact_id,
        contact_display_name=record.contact_display_name,
        contact_relationship_label=record.contact_relationship_label,
        status=record.status,
        created_at=record.created_at,
        updated_at=record.updated_at,
        failure_reason=record.failure_reason,
        is_simulated=True,
        provider=record.provider,
    )


def _to_response(record) -> EmergencyReportResponse:
    notifications = [_notification_schema(item) for item in record.notifications]
    if record.status == "ACCEPTED":
        message = (
            "Your demo emergency report was accepted by EnatSafe. "
            "Acceptance is by the demo backend only. "
            "No emergency services or contacts have been notified."
        )
    else:
        message = (
            record.reason
            or "Demo report rejected by EnatSafe. No emergency services were contacted."
        )
    return EmergencyReportResponse(
        report_id=record.report_id,
        status=record.status,
        created_at=record.created_at,
        event_id=record.event_id,
        reason=record.reason,
        is_simulated=True,
        contacts_emergency_services=False,
        message=message,
        notifications=notifications,
        notifications_are_simulated=True,
    )


@router.post("", response_model=EmergencyReportResponse)
def create_emergency_report(
    payload: EmergencyReportCreateRequest,
) -> EmergencyReportResponse:
    if not payload.confirmed or payload.is_simulated is not True:
        raise HTTPException(
            status_code=400,
            detail={
                "error": {
                    "code": "confirmation_required",
                    "message": (
                        "Explicit confirmation and is_simulated=true are required "
                        "before submitting a demo emergency report."
                    ),
                }
            },
        )
    record = submit_confirmed_demo_report(emergency_service)
    return _to_response(record)


@router.get("/{report_id}", response_model=EmergencyReportResponse)
def read_emergency_report(report_id: str) -> EmergencyReportResponse:
    record = get_emergency_report(report_id)
    if record is None:
        raise HTTPException(
            status_code=404,
            detail={
                "error": {
                    "code": "not_found",
                    "message": "Demo emergency report was not found.",
                }
            },
        )
    return _to_response(record)
