from __future__ import annotations

from functools import lru_cache

from app.ai.config import load_ai_config
from app.ai.conversation import ConversationService, build_conversation_service
from app.ai.speech_recognition import SpeechRecognitionService, build_speech_recognition_service
from app.ai.speech_synthesis import SpeechSynthesisService, build_speech_synthesis_service


@lru_cache(maxsize=1)
def get_speech_recognition_service() -> SpeechRecognitionService:
    config = load_ai_config()
    attempt = config.mode == "attempt" or config.enable_asr_attempt
    return build_speech_recognition_service(attempt=attempt, model_id=config.asr_model_id)


@lru_cache(maxsize=1)
def get_conversation_service() -> ConversationService:
    config = load_ai_config()
    attempt = config.mode == "attempt" or config.enable_conversation_model_attempt
    return build_conversation_service(
        attempt_neural=attempt,
        model_id=config.conversation_model_id,
    )


@lru_cache(maxsize=1)
def get_speech_synthesis_service() -> SpeechSynthesisService:
    config = load_ai_config()
    attempt = config.mode == "attempt" or config.enable_tts_attempt
    return build_speech_synthesis_service(attempt=attempt, model_id=config.tts_model_id)
