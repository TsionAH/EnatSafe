from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

import pytest
from fastapi.testclient import TestClient

from app.api import emergency_events as emergency_api
from app.main import app
from app.models.enums import EmergencyEventStatus
from app.repositories.emergency_repository import EmergencyRepository
from app.services.emergency_service import DEMO_USER_ID, EmergencyService, EmergencyServiceError

client = TestClient(app)

PROHIBITED_KEYS = {
    "phone",
    "phone_number",
    "email",
    "email_address",
    "messaging_handle",
    "telegram",
    "whatsapp",
    "signal",
    "coordinates",
    "latitude",
    "longitude",
    "location",
    "location_coordinates",
    "audio_metadata",
    "audio_url",
    "transcript",
    "transcripts",
    "evidence_upload",
    "evidence_uploads",
    "evidence_url",
}

LEGAL_TRANSITIONS = [
    ("HELP_REQUESTED", "USER_CONFIRMED"),
    ("HELP_REQUESTED", "CANCELLED"),
    ("USER_CONFIRMED", "DEMO_ALERT_CREATED"),
    ("USER_CONFIRMED", "CANCELLED"),
    ("DEMO_ALERT_CREATED", "LOCATION_PREVIEWED"),
    ("DEMO_ALERT_CREATED", "DEMO_CONTACT_NOTIFICATION"),
    ("DEMO_ALERT_CREATED", "RESOLVED"),
    ("DEMO_ALERT_CREATED", "CANCELLED"),
    ("LOCATION_PREVIEWED", "DEMO_CONTACT_NOTIFICATION"),
    ("LOCATION_PREVIEWED", "RESOLVED"),
    ("LOCATION_PREVIEWED", "CANCELLED"),
    ("DEMO_CONTACT_NOTIFICATION", "RESOLVED"),
    ("DEMO_CONTACT_NOTIFICATION", "CANCELLED"),
]


def assert_prohibited_keys_absent(payload: object) -> None:
    if isinstance(payload, dict):
        assert PROHIBITED_KEYS.isdisjoint(payload.keys())
        for value in payload.values():
            assert_prohibited_keys_absent(value)
    elif isinstance(payload, list):
        for item in payload:
            assert_prohibited_keys_absent(item)


@pytest.fixture(autouse=True)
def reset_emergency_service() -> None:
    emergency_api._service = EmergencyService(EmergencyRepository())


def create_pending_event() -> str:
    response = client.post(
        "/api/demo/emergency-events",
        json={"status": "HELP_REQUESTED", "is_simulated": True},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["event"]["user_id"] == DEMO_USER_ID
    return body["event"]["id"]


def get_event_state(event_id: str) -> str:
    response = client.get("/api/demo/emergency-events")
    assert response.status_code == 200
    events = {event["id"]: event["status"] for event in response.json()["events"]}
    return events[event_id]


def promote_to_state(event_id: str, target_state: str) -> None:
    sequence: dict[str, list[str]] = {
        "HELP_REQUESTED": [],
        "USER_CONFIRMED": ["USER_CONFIRMED"],
        "DEMO_ALERT_CREATED": ["USER_CONFIRMED", "DEMO_ALERT_CREATED"],
        "LOCATION_PREVIEWED": ["USER_CONFIRMED", "DEMO_ALERT_CREATED", "LOCATION_PREVIEWED"],
        "DEMO_CONTACT_NOTIFICATION": [
            "USER_CONFIRMED",
            "DEMO_ALERT_CREATED",
            "DEMO_CONTACT_NOTIFICATION",
        ],
        "RESOLVED": ["USER_CONFIRMED", "DEMO_ALERT_CREATED", "RESOLVED"],
        "CANCELLED": ["CANCELLED"],
    }
    for next_state in sequence[target_state]:
        response = client.patch(
            f"/api/demo/emergency-events/{event_id}/status",
            json={"status": next_state},
        )
        assert response.status_code == 200


def test_create_event_starts_pending_and_is_simulated() -> None:
    event_id = create_pending_event()
    body = client.get("/api/demo/emergency-events").json()
    event = next(item for item in body["events"] if item["id"] == event_id)
    assert body["is_simulated"] is True
    assert event["status"] == "HELP_REQUESTED"
    assert event["user_id"] == DEMO_USER_ID
    assert event["resolved_at"] is None
    assert event["is_simulated"] is True
    assert_prohibited_keys_absent(body)


def test_list_endpoint_is_scoped_to_fixed_demo_user() -> None:
    demo_event_id = create_pending_event()

    response = client.get("/api/demo/emergency-events")
    assert response.status_code == 200
    events = response.json()["events"]
    assert {event["id"] for event in events} == {demo_event_id}
    assert all(event["user_id"] == DEMO_USER_ID for event in events)

    response_with_query = client.get("/api/demo/emergency-events?user_id=demo-user-2")
    assert response_with_query.status_code == 200
    queried_event_ids = {event["id"] for event in response_with_query.json()["events"]}
    assert queried_event_ids == {demo_event_id}


def test_create_rejects_caller_supplied_user_id() -> None:
    response = client.post(
        "/api/demo/emergency-events",
        json={
            "user_id": "demo-user-2",
            "status": "HELP_REQUESTED",
            "is_simulated": True,
        },
    )
    assert response.status_code == 422

    listed = client.get("/api/demo/emergency-events")
    assert listed.status_code == 200
    assert listed.json()["events"] == []


def test_create_rejects_invalid_payload_data() -> None:
    bad_status = client.post(
        "/api/demo/emergency-events",
        json={"status": "DEMO_ALERT_CREATED", "is_simulated": True},
    )
    assert bad_status.status_code == 422

    bad_simulation_flag = client.post(
        "/api/demo/emergency-events",
        json={"status": "HELP_REQUESTED", "is_simulated": False},
    )
    assert bad_simulation_flag.status_code == 422


@pytest.mark.parametrize(("source_state", "target_state"), LEGAL_TRANSITIONS)
def test_documented_legal_transitions_succeed(source_state: str, target_state: str) -> None:
    event_id = create_pending_event()
    promote_to_state(event_id, source_state)

    response = client.patch(
        f"/api/demo/emergency-events/{event_id}/status",
        json={"status": target_state},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["event"]["status"] == target_state
    assert body["event"]["user_id"] == DEMO_USER_ID
    if target_state == "RESOLVED":
        assert body["event"]["resolved_at"] is not None
    assert_prohibited_keys_absent(body)


@pytest.mark.parametrize("terminal_state", ["RESOLVED", "CANCELLED"])
def test_terminal_states_are_immutable(terminal_state: str) -> None:
    event_id = create_pending_event()
    promote_to_state(event_id, terminal_state)

    before_state = get_event_state(event_id)
    response = client.patch(
        f"/api/demo/emergency-events/{event_id}/status",
        json={"status": "CANCELLED"},
    )
    assert response.status_code == 409
    assert response.json()["error"] == {
        "code": "invalid_transition",
        "message": "That status change is not allowed.",
    }
    assert get_event_state(event_id) == before_state


def test_invalid_transition_returns_documented_error_and_does_not_mutate_state() -> None:
    event_id = create_pending_event()
    before_state = get_event_state(event_id)

    response = client.patch(
        f"/api/demo/emergency-events/{event_id}/status",
        json={"status": "RESOLVED"},
    )
    assert response.status_code == 409
    assert response.json()["error"] == {
        "code": "invalid_transition",
        "message": "That status change is not allowed.",
    }
    assert get_event_state(event_id) == before_state


def test_unknown_event_id_returns_404_with_stable_error_shape() -> None:
    response = client.patch(
        "/api/demo/emergency-events/event-does-not-exist/status",
        json={"status": "USER_CONFIRMED"},
    )
    assert response.status_code == 404
    assert response.json() == {
        "error": {
            "code": "event_not_found",
            "message": "The requested event does not exist.",
        }
    }


def test_patch_help_requested_status_returns_400_and_matches_openapi_metadata() -> None:
    event_id = create_pending_event()

    openapi = app.openapi()
    patch_operation = openapi["paths"]["/api/demo/emergency-events/{event_id}/status"]["patch"]
    assert "400" in patch_operation["responses"]

    response = client.patch(
        f"/api/demo/emergency-events/{event_id}/status",
        json={"status": "HELP_REQUESTED"},
    )
    assert response.status_code == 400
    assert response.json() == {
        "error": {
            "code": "invalid_transition",
            "message": "That status change is not allowed.",
        }
    }


def test_second_pending_create_is_rejected() -> None:
    first_event_id = create_pending_event()

    second = client.post(
        "/api/demo/emergency-events",
        json={"status": "HELP_REQUESTED", "is_simulated": True},
    )
    assert second.status_code == 409
    assert second.json()["error"] == {
        "code": "active_event_conflict",
        "message": "Only one pending or active emergency event is allowed at a time.",
    }

    events = client.get("/api/demo/emergency-events").json()["events"]
    assert len(events) == 1
    assert events[0]["id"] == first_event_id
    assert events[0]["status"] == "HELP_REQUESTED"


@pytest.mark.parametrize(
    "occupied_status",
    [
        "USER_CONFIRMED",
        "DEMO_ALERT_CREATED",
        "LOCATION_PREVIEWED",
        "DEMO_CONTACT_NOTIFICATION",
    ],
)
def test_second_create_rejected_while_active_event_exists(occupied_status: str) -> None:
    event_id = create_pending_event()
    promote_to_state(event_id, occupied_status)

    second = client.post(
        "/api/demo/emergency-events",
        json={"status": "HELP_REQUESTED", "is_simulated": True},
    )
    assert second.status_code == 409
    assert second.json()["error"]["code"] == "active_event_conflict"
    assert get_event_state(event_id) == occupied_status


@pytest.mark.parametrize("terminal_state", ["RESOLVED", "CANCELLED"])
def test_new_event_allowed_after_previous_becomes_terminal(terminal_state: str) -> None:
    first_event_id = create_pending_event()
    promote_to_state(first_event_id, terminal_state)
    assert get_event_state(first_event_id) == terminal_state

    second_event_id = create_pending_event()
    assert second_event_id != first_event_id
    assert get_event_state(second_event_id) == "HELP_REQUESTED"


def test_concurrent_create_requests_result_in_exactly_one_success() -> None:
    """Process-local lock coverage: concurrent creates admit exactly one pending event."""

    repository = EmergencyRepository()
    service = EmergencyService(repository)
    barrier = Barrier(2)

    def create_once() -> tuple[str, str | None]:
        barrier.wait()
        try:
            from app.schemas.emergency import EmergencyEventCreateRequest

            response = service.create_event(
                EmergencyEventCreateRequest(status=EmergencyEventStatus.HELP_REQUESTED, is_simulated=True)
            )
            return ("ok", response.event.id)
        except EmergencyServiceError as exc:
            return (exc.code, None)

    with ThreadPoolExecutor(max_workers=2) as executor:
        future_a = executor.submit(create_once)
        future_b = executor.submit(create_once)
        result_a = future_a.result()
        result_b = future_b.result()

    results = [result_a, result_b]
    success_count = sum(1 for code, _ in results if code == "ok")
    conflict_count = sum(1 for code, _ in results if code == "active_event_conflict")
    assert success_count == 1
    assert conflict_count == 1

    events = repository.list_events(DEMO_USER_ID)
    assert len(events) == 1
    assert events[0].status == EmergencyEventStatus.HELP_REQUESTED
