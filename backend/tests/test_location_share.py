from __future__ import annotations

from fastapi.testclient import TestClient

from app.demo_location import (
    DEMO_SITE_ID,
    DEMO_SITE_LATITUDE,
    DEMO_SITE_LONGITUDE,
    clear_location_share_requests_for_tests,
)
from app.main import app

client = TestClient(app)


def setup_function() -> None:
    clear_location_share_requests_for_tests()


def test_demo_site_endpoint_returns_synthetic_coordinates() -> None:
    response = client.get("/api/demo/location-share/site")
    assert response.status_code == 200
    body = response.json()
    assert body["is_simulated"] is True
    assert body["is_synthetic"] is True
    assert body["site_id"] == DEMO_SITE_ID
    assert body["latitude"] == DEMO_SITE_LATITUDE
    assert body["longitude"] == DEMO_SITE_LONGITUDE
    assert "DEMO LOCATION" in body["label"]


def test_valid_demo_location_request_is_accepted() -> None:
    response = client.post(
        "/api/demo/location-share/requests",
        json={
            "site_id": DEMO_SITE_ID,
            "latitude": DEMO_SITE_LATITUDE,
            "longitude": DEMO_SITE_LONGITUDE,
            "confirmed": True,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ACCEPTED"
    assert body["is_simulated"] is True
    assert body["contacts_emergency_services"] is False
    assert body["request_id"].startswith("locreq_")
    assert body["created_at"]


def test_unconfirmed_request_is_rejected_by_api() -> None:
    response = client.post(
        "/api/demo/location-share/requests",
        json={
            "site_id": DEMO_SITE_ID,
            "latitude": DEMO_SITE_LATITUDE,
            "longitude": DEMO_SITE_LONGITUDE,
            "confirmed": False,
        },
    )
    assert response.status_code == 400


def test_browser_like_coordinates_are_rejected() -> None:
    response = client.post(
        "/api/demo/location-share/requests",
        json={
            "site_id": DEMO_SITE_ID,
            "latitude": 9.03,
            "longitude": 38.74,
            "confirmed": True,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "REJECTED"
    assert body["reason"]
    assert body["contacts_emergency_services"] is False


def test_status_retrieval_and_duplicate_submissions() -> None:
    first = client.post(
        "/api/demo/location-share/requests",
        json={
            "site_id": DEMO_SITE_ID,
            "latitude": DEMO_SITE_LATITUDE,
            "longitude": DEMO_SITE_LONGITUDE,
            "confirmed": True,
        },
    ).json()
    second = client.post(
        "/api/demo/location-share/requests",
        json={
            "site_id": DEMO_SITE_ID,
            "latitude": DEMO_SITE_LATITUDE,
            "longitude": DEMO_SITE_LONGITUDE,
            "confirmed": True,
        },
    ).json()
    assert first["request_id"] != second["request_id"]

    fetched = client.get(f"/api/demo/location-share/requests/{first['request_id']}")
    assert fetched.status_code == 200
    assert fetched.json()["request_id"] == first["request_id"]
    assert fetched.json()["status"] == "ACCEPTED"

    missing = client.get("/api/demo/location-share/requests/locreq_missing")
    assert missing.status_code == 404
