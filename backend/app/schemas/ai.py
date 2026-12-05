from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


AiIntent = Literal[
    "OPEN_ASSISTANT",
    "REQUEST_HELP",
    "CLARIFY_HELP",
    "SHARE_LOCATION_PREVIEW",
    "SHOW_CALL_OPTIONS",
    "SHOW_TRUSTED_CONTACTS",
    "SHOW_SUPPORT_DIRECTORY",
    "MARK_USER_SAFE",
    "SHOW_RECORDING_DEMO",
    "UNKNOWN",
]


class AiProviderStatus(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str
    available: bool
    model_id: str | None = None
    reason: str | None = None


class AiHealthResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: Literal["ok", "degraded", "unavailable"]
    is_simulated: bool
    speech_recognition: AiProviderStatus
    conversation: AiProviderStatus
    speech_synthesis: AiProviderStatus
    gemini_live: AiProviderStatus
    notes: list[str] = Field(default_factory=list)


class TranscribeResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    available: bool
    text: str | None = None
    confidence: float | None = None
    language: Literal["am"] = "am"
    provider: str
    model_id: str | None = None
    error: str | None = None
    is_simulated: bool = True
    audio_retained: Literal[False] = False


class ChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    message: str = Field(min_length=1, max_length=2000)
    history: list[str] = Field(default_factory=list, max_length=20)


class ChatResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    available: bool
    reply_am: str
    intent: AiIntent
    requires_confirmation: bool
    provider: str
    model_id: str | None = None
    error: str | None = None
    is_simulated: bool = True
    executes_emergency_action: Literal[False] = False


class SpeakRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    text: str = Field(min_length=1, max_length=2000)


class SpeakResponse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    available: bool
    audio_base64: str | None = None
    media_type: str | None = None
    provider: str
    model_id: str | None = None
    error: str | None = None
    is_simulated: bool = True
    text_retained: Literal[False] = False
