from __future__ import annotations

from fastapi.testclient import TestClient

from app.demo_emergency_report import clear_emergency_reports_for_tests
from app.demo_notifications import (
    SimulatedNotificationProvider,
    clear_notifications_for_tests,
    create_simulated_notifications,
    set_notification_provider_for_tests,
)
from app.main import app
from app.repositories.emergency_repository import EmergencyRepository
from app.services.demo_singletons import demo_repository, demo_service, emergency_service

client = TestClient(app)


def setup_function() -> None:
    clear_emergency_reports_for_tests()
    clear_notifications_for_tests()
    demo_repository.reset_for_tests()
    emergency_service._repository = EmergencyRepository()  # noqa: SLF001


def test_accepted_report_creates_simulated_notifications_for_eligible_contacts() -> None:
    response = client.post(
        "/api/demo/emergency-reports",
        json={"confirmed": True, "is_simulated": True},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ACCEPTED"
    assert body["notifications_are_simulated"] is True
    assert len(body["notifications"]) == 2
    for item in body["notifications"]:
        assert item["status"] == "SIMULATED_ACCEPTED"
        assert item["is_simulated"] is True
        assert item["provider"] == "simulated_demo"
        assert "phone" not in item


def test_disabled_contact_excluded_from_notifications() -> None:
    client.patch(
        "/api/demo/contacts/demo-contact-2",
        json={"emergency_notifications_enabled": False},
    )
    client.patch(
        "/api/demo/contacts/demo-contact-1",
        json={"is_active": False},
    )
    response = client.post(
        "/api/demo/emergency-reports",
        json={"confirmed": True, "is_simulated": True},
    )
    assert response.status_code == 200
    assert response.json()["notifications"] == []


def test_partial_notification_failures_are_independent() -> None:
    contacts = demo_service.list_eligible_notification_contacts()
    assert len(contacts) >= 2
    fail_id = contacts[0].id
    set_notification_provider_for_tests(
        SimulatedNotificationProvider(fail_contact_ids={fail_id})
    )
    response = client.post(
        "/api/demo/emergency-reports",
        json={"confirmed": True, "is_simulated": True},
    )
    body = response.json()
    assert body["status"] == "ACCEPTED"
    statuses = {item["trusted_contact_id"]: item["status"] for item in body["notifications"]}
    assert statuses[fail_id] == "SIMULATED_FAILED"
    assert any(status == "SIMULATED_ACCEPTED" for status in statuses.values())
    failed = next(
        item for item in body["notifications"] if item["trusted_contact_id"] == fail_id
    )
    assert failed["failure_reason"]


def test_duplicate_notification_prevention_for_same_report_and_contact() -> None:
    contacts = demo_service.list_eligible_notification_contacts()[:1]
    first = create_simulated_notifications(
        report_id="demorpt_dup",
        emergency_event_id="evt_dup",
        contacts=contacts,
    )
    second = create_simulated_notifications(
        report_id="demorpt_dup",
        emergency_event_id="evt_dup",
        contacts=contacts,
    )
    assert len(first) == 1
    assert len(second) == 1
    assert first[0].id == second[0].id
