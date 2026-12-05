"""Replaceable Gemini Live provider (server-side only)."""

from __future__ import annotations

import os
from dataclasses import dataclass
from typing import Any

# Gemini Developer API Live model with documented Amharic (`am`) support.
# Pricing page lists Free Tier input/output as free of charge for this model family.
DEFAULT_GEMINI_LIVE_MODEL = "gemini-3.8-live"
DEFAULT_GEMINI_LIVE_LANGUAGE = "am"
DEFAULT_GEMINI_LIVE_VOICE = "Zephyr"

DERASH_SYSTEM_INSTRUCTION = """
You are Derash, the EnatSafe voice assistant for a hackathon safety demonstration in Ethiopia.
RESPOND IN Amharic. YOU MUST RESPOND UNMISTAKABLY IN Amharic.
Prefer Amharic. Respond naturally and concisely in Amharic. You may handle Amharic/English code-switching,
but default replies must be Amharic. Be respectful and clear.

Hard safety rules:
- You cannot call emergency services, police, SMS, email, or any person.
- You cannot create, confirm, cancel, or resolve emergency events.
- You cannot send location or notify contacts.
- You cannot start recording.
- Never claim that help was dispatched, an alert was delivered, or police were contacted.
- Keep greetings short. Do not lecture about Begin/Confirm unless the user asks how to start emergency help.
- If the user asks for emergency help, briefly say they must open the emergency screen and confirm themselves.
- Do not invent police stations, phone numbers, organizations, or delivery results.
""".strip()


@dataclass(frozen=True)
class GeminiLiveStatus:
    available: bool
    model_id: str
    reason: str | None
    api_key_configured: bool
    language_code: str


def get_gemini_api_key() -> str | None:
    raw = os.getenv("GEMINI_API_KEY", "").strip()
    return raw or None


def get_gemini_live_model() -> str:
    return (
        os.getenv("GEMINI_LIVE_MODEL", DEFAULT_GEMINI_LIVE_MODEL).strip()
        or DEFAULT_GEMINI_LIVE_MODEL
    )


def get_gemini_live_language() -> str:
    return (
        os.getenv("GEMINI_LIVE_LANGUAGE", DEFAULT_GEMINI_LIVE_LANGUAGE).strip()
        or DEFAULT_GEMINI_LIVE_LANGUAGE
    )


def get_gemini_live_voice() -> str:
    return (
        os.getenv("GEMINI_LIVE_VOICE", DEFAULT_GEMINI_LIVE_VOICE).strip()
        or DEFAULT_GEMINI_LIVE_VOICE
    )


def gemini_live_status() -> GeminiLiveStatus:
    model_id = get_gemini_live_model()
    language_code = get_gemini_live_language()
    key = get_gemini_api_key()
    if not key:
        return GeminiLiveStatus(
            available=False,
            model_id=model_id,
            reason=(
                "GEMINI_API_KEY is not configured in the backend environment. "
                "Gemini Live remains unavailable."
            ),
            api_key_configured=False,
            language_code=language_code,
        )
    try:
        import google.genai  # noqa: F401
    except Exception as exc:  # pragma: no cover - env dependent
        return GeminiLiveStatus(
            available=False,
            model_id=model_id,
            reason=f"google-genai SDK is not importable ({exc}).",
            api_key_configured=True,
            language_code=language_code,
        )
    return GeminiLiveStatus(
        available=True,
        model_id=model_id,
        reason=None,
        api_key_configured=True,
        language_code=language_code,
    )


def build_live_connect_config(types_module: Any) -> Any:
    """
    Build LiveConnectConfig for the selected Gemini Live model.

    gemini-3.8-live supports speech_config.language_code (BCP-47), including Amharic `am`.
    """
    language_code = get_gemini_live_language()
    voice_name = get_gemini_live_voice()
    return types_module.LiveConnectConfig(
        response_modalities=["AUDIO"],
        system_instruction=DERASH_SYSTEM_INSTRUCTION,
        input_audio_transcription=types_module.AudioTranscriptionConfig(),
        output_audio_transcription=types_module.AudioTranscriptionConfig(),
        speech_config=types_module.SpeechConfig(
            language_code=language_code,
            voice_config=types_module.VoiceConfig(
                prebuilt_voice_config=types_module.PrebuiltVoiceConfig(
                    voice_name=voice_name
                )
            ),
        ),
    )


def classify_live_error(message: str) -> str:
    lower = message.lower()
    if "api key" in lower or "unauthenticated" in lower or "401" in lower:
        return "invalid_or_missing_api_key"
    if "429" in lower or "quota" in lower or "resource_exhausted" in lower:
        return "quota_exceeded"
    if "opening handshake" in lower or "handshake timeout" in lower:
        return "gemini_handshake_timeout"
    if "expired" in lower or "deadline" in lower:
        return "session_expired"
    if "connect" in lower or "websocket" in lower or "unavailable" in lower:
        return "connection_failure"
    return "provider_error"
