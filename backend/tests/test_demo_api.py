from fastapi.testclient import TestClient

from app.main import app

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


def assert_prohibited_keys_absent(payload: object) -> None:
    if isinstance(payload, dict):
        assert PROHIBITED_KEYS.isdisjoint(payload.keys())
        for value in payload.values():
            assert_prohibited_keys_absent(value)
    elif isinstance(payload, list):
        for item in payload:
            assert_prohibited_keys_absent(item)


def test_profile_returns_one_fictional_demo_user() -> None:
    response = client.get("/api/demo/profile")

    assert response.status_code == 200
    body = response.json()
    assert body == {
        "profile": {
            "id": "demo-user-1",
            "display_name": "Demo user",
            "preferred_language": "en",
            "created_at": "2026-12-05T00:00:00Z",
        },
        "is_simulated": True,
    }
    assert_prohibited_keys_absent(body)


def test_contacts_return_demo_records_without_communication_details() -> None:
    response = client.get("/api/demo/contacts")

    assert response.status_code == 200
    body = response.json()
    assert body["is_simulated"] is True
    assert body["max_active_contacts"] == 3
    assert len(body["contacts"]) == 2
    for contact in body["contacts"]:
        assert contact["is_demo_record"] is True
        assert contact["is_active"] is True
        assert contact["emergency_notifications_enabled"] is True
        assert set(contact) == {
            "id",
            "user_id",
            "display_name",
            "relationship_label",
            "is_demo_record",
            "is_active",
            "emergency_notifications_enabled",
        }
    assert_prohibited_keys_absent(body)


def test_support_returns_empty_verified_directory() -> None:
    response = client.get("/api/support")

    assert response.status_code == 200
    body = response.json()
    assert body == {
        "organizations": [],
        "empty_state": "No verified support organizations are available in this demonstration yet.",
        "is_simulated": True,
    }
    assert_prohibited_keys_absent(body)


def test_wearable_returns_synthetic_fixture_only() -> None:
    response = client.get("/api/demo/wearable")

    assert response.status_code == 200
    body = response.json()
    assert body == {
        "wearable": {
            "id": "wearable-demo-1",
            "demo_name": "Simulation band",
            "connection_state": "disconnected",
            "battery_percent": 76,
            "is_simulated": True,
        },
        "is_simulated": True,
    }
    assert_prohibited_keys_absent(body)
