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


def test_openapi_exposes_only_the_health_route() -> None:
    paths = set(app.openapi()["paths"])

    assert paths == {"/health"}
