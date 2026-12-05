from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_ai_health_reports_degraded_with_deterministic_chat(monkeypatch) -> None:
    # Keep this assertion independent of a developer machine's local GEMINI_API_KEY.
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    response = client.get("/api/ai/health")
    assert response.status_code == 200
    body = response.json()
    assert body["is_simulated"] is True
    assert body["conversation"]["available"] is True
    assert body["speech_recognition"]["available"] is False
    assert body["speech_synthesis"]["available"] is False
    assert body["gemini_live"]["available"] is False
    assert body["status"] == "degraded"
    assert "SaarAI" in (body["speech_recognition"]["reason"] or "")


def test_transcribe_empty_audio_fails_honestly() -> None:
    response = client.post(
        "/api/ai/transcribe",
        files={"audio": ("empty.webm", b"", "audio/webm")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["available"] is False
    assert body["text"] is None
    assert body["audio_retained"] is False
    assert "Empty" in (body["error"] or "")


def test_transcribe_nonempty_audio_does_not_fabricate_text() -> None:
    response = client.post(
        "/api/ai/transcribe",
        files={"audio": ("sample.webm", b"not-real-audio", "audio/webm")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["available"] is False
    assert body["text"] is None
    assert body["audio_retained"] is False


def test_chat_amharic_help_opens_emergency_intent_without_executing() -> None:
    first = client.post("/api/ai/chat", json={"message": "እርዳኝ", "history": []})
    assert first.status_code == 200
    first_body = first.json()
    assert first_body["intent"] == "REQUEST_HELP"
    assert first_body["requires_confirmation"] is True
    assert first_body["executes_emergency_action"] is False
    assert "ያረጋግጡ" in first_body["reply_am"]

    second = client.post(
        "/api/ai/chat",
        json={"message": "አደጋ ላይ ነኝ፣ እርዳኝ", "history": ["እርዳኝ"]},
    )
    assert second.status_code == 200
    second_body = second.json()
    assert second_body["intent"] == "REQUEST_HELP"
    assert second_body["requires_confirmation"] is True
    assert second_body["executes_emergency_action"] is False


def test_chat_unknown_asks_clarification() -> None:
    response = client.post("/api/ai/chat", json={"message": "እፈራለሁ", "history": []})
    assert response.status_code == 200
    body = response.json()
    assert body["intent"] == "UNKNOWN"
    assert "አልገባኝም" in body["reply_am"]


def test_speak_unavailable_does_not_fabricate_audio() -> None:
    response = client.post("/api/ai/speak", json={"text": "ሰላም! ምን ላግዝ?"})
    assert response.status_code == 200
    body = response.json()
    assert body["available"] is False
    assert body["audio_base64"] is None
    assert body["text_retained"] is False
