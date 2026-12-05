"""Simulated emergency-contact notification records (no real delivery)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from threading import Lock
from typing import Literal, Protocol
from uuid import uuid4

from app.models.records import TrustedContactRecord

SimulatedNotificationStatus = Literal[
    "SIMULATED_PENDING",
    "SIMULATED_ACCEPTED",
    "SIMULATED_FAILED",
]


@dataclass
class DemoNotificationRecord:
    id: str
    emergency_event_id: str
    report_id: str
    trusted_contact_id: str
    contact_display_name: str
    contact_relationship_label: str
    status: SimulatedNotificationStatus
    created_at: str
    updated_at: str
    failure_reason: str | None
    is_simulated: bool
    provider: str


class NotificationProvider(Protocol):
    def deliver(
        self, contact: TrustedContactRecord
    ) -> tuple[SimulatedNotificationStatus, str | None]:
        """Return simulated status and optional failure reason."""


class SimulatedNotificationProvider:
    """Development-only provider. Never sends SMS, email, or push."""

    def __init__(self, fail_contact_ids: set[str] | None = None) -> None:
        self.fail_contact_ids = fail_contact_ids or set()

    def deliver(
        self, contact: TrustedContactRecord
    ) -> tuple[SimulatedNotificationStatus, str | None]:
        if contact.id in self.fail_contact_ids:
            return (
                "SIMULATED_FAILED",
                "Simulated provider rejected this demo notification.",
            )
        return ("SIMULATED_ACCEPTED", None)


_lock = Lock()
_notifications: dict[str, DemoNotificationRecord] = {}
# Idempotency: one notification per report + contact.
_keys: dict[tuple[str, str], str] = {}
_provider: NotificationProvider = SimulatedNotificationProvider()


def clear_notifications_for_tests() -> None:
    with _lock:
        _notifications.clear()
        _keys.clear()
        global _provider
        _provider = SimulatedNotificationProvider()


def set_notification_provider_for_tests(provider: NotificationProvider) -> None:
    global _provider
    _provider = provider


def list_notifications_for_report(report_id: str) -> list[DemoNotificationRecord]:
    with _lock:
        return [
            record
            for record in _notifications.values()
            if record.report_id == report_id
        ]


def create_simulated_notifications(
    *,
    report_id: str,
    emergency_event_id: str,
    contacts: list[TrustedContactRecord],
) -> list[DemoNotificationRecord]:
    """
    Create one simulated notification per eligible contact.

    Duplicate (report_id, contact_id) pairs reuse the existing record.
    Partial failures are recorded independently and do not erase successes.
    """
    created_at = datetime.now(timezone.utc).isoformat()
    results: list[DemoNotificationRecord] = []

    with _lock:
        for contact in contacts:
            key = (report_id, contact.id)
            existing_id = _keys.get(key)
            if existing_id and existing_id in _notifications:
                results.append(_notifications[existing_id])
                continue

            status, failure_reason = _provider.deliver(contact)
            notification_id = f"demonotif_{uuid4().hex[:12]}"
            record = DemoNotificationRecord(
                id=notification_id,
                emergency_event_id=emergency_event_id,
                report_id=report_id,
                trusted_contact_id=contact.id,
                contact_display_name=contact.display_name,
                contact_relationship_label=contact.relationship_label,
                status=status,
                created_at=created_at,
                updated_at=created_at,
                failure_reason=failure_reason,
                is_simulated=True,
                provider="simulated_demo",
            )
            _notifications[notification_id] = record
            _keys[key] = notification_id
            results.append(record)

    return results
