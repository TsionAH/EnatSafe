from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app
from app.services.demo_singletons import demo_repository

client = TestClient(app)

PROHIBITED_KEYS = {
    "phone",
    "phone_number",
    "email",
    "otp",
    "otp_hash",
    "verified_phone",
    "is_verified",
}


def setup_function() -> None:
    demo_repository.reset_for_tests()


def assert_no_phone_fields(payload: object) -> None:
    if isinstance(payload, dict):
        assert PROHIBITED_KEYS.isdisjoint(payload.keys())
        for value in payload.values():
            assert_no_phone_fields(value)
    elif isinstance(payload, list):
        for item in payload:
            assert_no_phone_fields(item)


def test_list_contacts_includes_activation_flags_without_phones() -> None:
    response = client.get("/api/demo/contacts")
    assert response.status_code == 200
    body = response.json()
    assert body["is_simulated"] is True
    assert body["max_active_contacts"] == 3
    assert len(body["contacts"]) == 2
    for contact in body["contacts"]:
        assert contact["is_active"] is True
        assert contact["emergency_notifications_enabled"] is True
        assert contact["is_demo_record"] is True
    assert_no_phone_fields(body)


def test_create_update_delete_contact() -> None:
    created = client.post(
        "/api/demo/contacts",
        json={
            "display_name": "Demo contact C",
            "relationship_label": "Cousin",
            "is_active": False,
            "emergency_notifications_enabled": False,
        },
    )
    assert created.status_code == 201
    contact = created.json()["contact"]
    assert contact["display_name"] == "Demo contact C"
    assert contact["is_active"] is False
    assert contact["emergency_notifications_enabled"] is False
    assert_no_phone_fields(created.json())

    updated = client.patch(
        f"/api/demo/contacts/{contact['id']}",
        json={
            "display_name": "Demo contact C renamed",
            "emergency_notifications_enabled": True,
        },
    )
    assert updated.status_code == 200
    assert updated.json()["contact"]["display_name"] == "Demo contact C renamed"
    assert updated.json()["contact"]["emergency_notifications_enabled"] is True

    deleted = client.delete(f"/api/demo/contacts/{contact['id']}")
    assert deleted.status_code == 204
    listed = client.get("/api/demo/contacts")
    assert all(item["id"] != contact["id"] for item in listed.json()["contacts"])


def test_maximum_three_active_contacts() -> None:
    third = client.post(
        "/api/demo/contacts",
        json={
            "display_name": "Demo contact C",
            "relationship_label": "Neighbor",
            "is_active": True,
        },
    )
    assert third.status_code == 201

    fourth = client.post(
        "/api/demo/contacts",
        json={
            "display_name": "Demo contact D",
            "relationship_label": "Colleague",
            "is_active": True,
        },
    )
    assert fourth.status_code == 409
    assert fourth.json()["detail"]["error"]["code"] == "active_contact_limit"

    inactive = client.post(
        "/api/demo/contacts",
        json={
            "display_name": "Demo contact D",
            "relationship_label": "Colleague",
            "is_active": False,
        },
    )
    assert inactive.status_code == 201


def test_activate_beyond_limit_is_rejected() -> None:
    inactive = client.post(
        "/api/demo/contacts",
        json={
            "display_name": "Demo contact C",
            "relationship_label": "Neighbor",
            "is_active": False,
        },
    ).json()["contact"]
    client.post(
        "/api/demo/contacts",
        json={
            "display_name": "Demo contact D",
            "relationship_label": "Aunt",
            "is_active": True,
        },
    )
    # Now 3 active (seed A, B + D). Activating C must fail.
    response = client.patch(
        f"/api/demo/contacts/{inactive['id']}",
        json={"is_active": True},
    )
    assert response.status_code == 409


def test_update_missing_contact_returns_not_found() -> None:
    response = client.patch(
        "/api/demo/contacts/missing-id",
        json={"display_name": "Nope"},
    )
    assert response.status_code == 404


def test_phone_fields_rejected_on_create() -> None:
    response = client.post(
        "/api/demo/contacts",
        json={
            "display_name": "Someone",
            "relationship_label": "Friend",
            "phone_number": "+251911234567",
        },
    )
    assert response.status_code == 422
