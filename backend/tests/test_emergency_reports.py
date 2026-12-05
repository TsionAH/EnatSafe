from __future__ import annotations

from fastapi.testclient import TestClient

from app.demo_emergency_report import clear_emergency_reports_for_tests
from app.demo_notifications import clear_notifications_for_tests
from app.main import app
from app.repositories.emergency_repository import EmergencyRepository
from app.services.demo_singletons import demo_repository, emergency_service

client = TestClient(app)


def setup_function() -> None:
    clear_emergency_reports_for_tests()
    clear_notifications_for_tests()
    demo_repository.reset_for_tests()
    # Reset shared in-memory emergency store between tests.
    emergency_service._repository = EmergencyRepository()  # noqa: SLF001


def test_unconfirmed_report_is_rejected_by_api() -> None:
    response = client.post(
        "/api/demo/emergency-reports",
        json={"confirmed": False, "is_simulated": True},
    )
    assert response.status_code == 400


def test_payload_with_gps_fields_is_rejected() -> None:
    response = client.post(
        "/api/demo/emergency-reports",
        json={
            "confirmed": True,
            "is_simulated": True,
            "latitude": 9.03,
            "longitude": 38.74,
        },
    )
    assert response.status_code == 422


def test_confirmed_demo_report_is_accepted() -> None:
    response = client.post(
        "/api/demo/emergency-reports",
        json={"confirmed": True, "is_simulated": True},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ACCEPTED"
    assert body["report_id"].startswith("demorpt_")
    assert body["event_id"]
    assert body["contacts_emergency_services"] is False
    assert body["notifications_are_simulated"] is True
    assert len(body["notifications"]) == 2
    assert all(item["status"] == "SIMULATED_ACCEPTED" for item in body["notifications"])
    assert "Your demo emergency report was accepted by EnatSafe" in body["message"]
    assert "demo backend only" in body["message"].lower()
    assert "No emergency services or contacts have been notified" in body["message"]

    fetched = client.get(f"/api/demo/emergency-reports/{body['report_id']}")
    assert fetched.status_code == 200
    assert fetched.json()["status"] == "ACCEPTED"
    assert len(fetched.json()["notifications"]) == 2


def test_duplicate_open_event_report_is_rejected() -> None:
    first = client.post(
        "/api/demo/emergency-reports",
        json={"confirmed": True, "is_simulated": True},
    )
    assert first.json()["status"] == "ACCEPTED"
    second = client.post(
        "/api/demo/emergency-reports",
        json={"confirmed": True, "is_simulated": True},
    )
    assert second.status_code == 200
    assert second.json()["status"] == "REJECTED"
    assert second.json()["contacts_emergency_services"] is False
