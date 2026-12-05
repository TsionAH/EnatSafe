from __future__ import annotations

from fastapi.testclient import TestClient
from google.genai import types

from app.ai import gemini_live
from app.main import app

client = TestClient(app)


def test_default_model_is_gemini_38_live() -> None:
    assert gemini_live.DEFAULT_GEMINI_LIVE_MODEL == "gemini-3.8-live"
    assert gemini_live.DEFAULT_GEMINI_LIVE_LANGUAGE == "am"


def test_model_override_env(monkeypatch) -> None:
    monkeypatch.setenv("GEMINI_LIVE_MODEL", "gemini-2.5-flash-native-audio-preview-12-2025")
    assert (
        gemini_live.get_gemini_live_model()
        == "gemini-2.5-flash-native-audio-preview-12-2025"
    )


def test_gemini_live_status_without_api_key(monkeypatch) -> None:
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    status = gemini_live.gemini_live_status()
    assert status.available is False
    assert status.api_key_configured is False
    assert status.model_id == gemini_live.DEFAULT_GEMINI_LIVE_MODEL
    assert status.language_code == "am"
    assert "GEMINI_API_KEY" in (status.reason or "")


def test_ai_health_includes_gemini_live_unavailable_without_key(monkeypatch) -> None:
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    response = client.get("/api/ai/health")
    assert response.status_code == 200
    body = response.json()
    assert "gemini_live" in body
    assert body["gemini_live"]["available"] is False
    assert body["gemini_live"]["model_id"] == gemini_live.DEFAULT_GEMINI_LIVE_MODEL
    assert body["conversation"]["available"] is True
    assert body["status"] == "degraded"


def test_live_connect_config_sets_amharic_language() -> None:
    config = gemini_live.build_live_connect_config(types)
    assert config.speech_config is not None
    assert config.speech_config.language_code == "am"
    assert config.response_modalities == [types.Modality.AUDIO] or config.response_modalities == [
        "AUDIO"
    ]
    assert "UNMISTAKABLY IN Amharic" in gemini_live.DERASH_SYSTEM_INSTRUCTION


def test_live_websocket_rejects_missing_key(monkeypatch) -> None:
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    with client.websocket_connect("/api/ai/live") as websocket:
        message = websocket.receive_json()
        assert message["type"] == "error"
        assert message["code"] == "unavailable"
        assert message["executes_emergency_action"] is False
        assert message["model_id"] == "gemini-3.8-live"


def test_live_websocket_requires_consent(monkeypatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-not-used-for-network")
    with client.websocket_connect("/api/ai/live") as websocket:
        websocket.send_json({"type": "start", "consent": False})
        message = websocket.receive_json()
        assert message["type"] == "error"
        assert message["code"] == "consent_required"
        assert message["executes_emergency_action"] is False


def test_classify_live_error_codes() -> None:
    assert gemini_live.classify_live_error("429 quota exceeded") == "quota_exceeded"
    assert gemini_live.classify_live_error("session expired") == "session_expired"
    assert gemini_live.classify_live_error("failed to connect websocket") == "connection_failure"
    assert gemini_live.classify_live_error("API key invalid") == "invalid_or_missing_api_key"
    assert (
        gemini_live.classify_live_error("timed out during opening handshake")
        == "gemini_handshake_timeout"
    )


def test_live_websocket_rejects_second_active_session(monkeypatch) -> None:
    from app.api import ai_live

    monkeypatch.setenv("GEMINI_API_KEY", "test-key-not-used-for-network")
    ai_live.reset_live_session_slots_for_tests()

    async def _busy_slot() -> None:
        assert await ai_live._acquire_live_session_slot() is True

    import asyncio

    asyncio.run(_busy_slot())
    try:
        with client.websocket_connect("/api/ai/live") as websocket:
            websocket.send_json({"type": "start", "consent": True})
            message = websocket.receive_json()
            assert message["type"] == "error"
            assert message["code"] == "session_busy"
            assert message["executes_emergency_action"] is False
    finally:
        ai_live.reset_live_session_slots_for_tests()


def test_system_instruction_forbids_emergency_execution() -> None:
    text = gemini_live.DERASH_SYSTEM_INSTRUCTION.lower()
    assert "cannot" in text
    assert "begin" in text
    assert "police" in text
