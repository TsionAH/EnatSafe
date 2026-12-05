"""AI provider configuration. Models are optional and may be unavailable."""

from __future__ import annotations

import os
from dataclasses import dataclass


@dataclass(frozen=True)
class AiConfig:
    """Runtime flags for optional local model loading."""

    # "unavailable" (default) | "attempt" — attempt never fabricates results.
    mode: str
    asr_model_id: str
    conversation_model_id: str
    tts_model_id: str
    enable_asr_attempt: bool
    enable_conversation_model_attempt: bool
    enable_tts_attempt: bool


def load_ai_config() -> AiConfig:
    mode = os.getenv("ENATSAFE_AI_MODE", "unavailable").strip().lower() or "unavailable"
    return AiConfig(
        mode=mode,
        asr_model_id=os.getenv("ENATSAFE_ASR_MODEL_ID", "SaarAI/Amharic-ASR-v3").strip(),
        conversation_model_id=os.getenv(
            "ENATSAFE_CONVERSATION_MODEL_ID",
            "b1n1yam/qwen-amh-2b",
        ).strip(),
        tts_model_id=os.getenv(
            "ENATSAFE_TTS_MODEL_ID",
            "gheero-Leyu/amharic-omnivoice-tts",
        ).strip(),
        enable_asr_attempt=os.getenv("ENATSAFE_AI_ATTEMPT_ASR", "0") == "1",
        enable_conversation_model_attempt=os.getenv("ENATSAFE_AI_ATTEMPT_CHAT_MODEL", "0")
        == "1",
        enable_tts_attempt=os.getenv("ENATSAFE_AI_ATTEMPT_TTS", "0") == "1",
    )
