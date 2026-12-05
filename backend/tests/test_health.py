from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_reports_demonstration_mode() -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "enatsafe-api",
        "mode": "demonstration",
    }


def test_openapi_exposes_expected_phase1_routes() -> None:
    paths = set(app.openapi()["paths"])

    assert paths == {
        "/health",
        "/api/demo/profile",
        "/api/demo/contacts",
        "/api/demo/wearable",
        "/api/demo/emergency-events",
        "/api/demo/emergency-events/{event_id}/status",
        "/api/support",
    }


def test_cors_allows_local_frontend_origins_for_health_preflight() -> None:
    for origin in ("http://127.0.0.1:3000", "http://localhost:3000"):
        response = client.options(
            "/health",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "content-type",
            },
        )
        assert response.status_code == 200
        assert response.headers["access-control-allow-origin"] == origin
        assert "GET" in response.headers["access-control-allow-methods"]
        assert "content-type" in response.headers["access-control-allow-headers"].lower()


def test_cors_rejects_unlisted_origin() -> None:
    response = client.options(
        "/health",
        headers={
            "Origin": "http://evil.example",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.headers.get("access-control-allow-origin") is None
