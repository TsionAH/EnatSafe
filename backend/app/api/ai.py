from __future__ import annotations

from fastapi import APIRouter, File, UploadFile

from app.ai.factory import (
    get_conversation_service,
    get_speech_recognition_service,
    get_speech_synthesis_service,
)
from app.ai.gemini_live import gemini_live_status
from app.schemas.ai import (
    AiHealthResponse,
    AiProviderStatus,
    ChatRequest,
    ChatResponse,
    SpeakRequest,
    SpeakResponse,
    TranscribeResponse,
)

router = APIRouter(prefix="/api/ai", tags=["ai"])

MAX_AUDIO_BYTES = 2_000_000


@router.get("/health", response_model=AiHealthResponse)
def ai_health() -> AiHealthResponse:
    asr = get_speech_recognition_service()
    chat = get_conversation_service()
    tts = get_speech_synthesis_service()
    live = gemini_live_status()
    asr_ok, asr_reason = asr.status()
    chat_ok, chat_reason = chat.status()
    tts_ok, tts_reason = tts.status()

    if live.available and chat_ok:
        status = "ok"
    elif chat_ok:
        status = "degraded"
    else:
        status = "unavailable"

    return AiHealthResponse(
        status=status,
        is_simulated=True,
        speech_recognition=AiProviderStatus(
            name=asr.provider_name,
            available=asr_ok,
            model_id=asr.model_id,
            reason=asr_reason,
        ),
        conversation=AiProviderStatus(
            name=chat.provider_name,
            available=chat_ok,
            model_id=chat.model_id,
            reason=chat_reason,
        ),
        speech_synthesis=AiProviderStatus(
            name=tts.provider_name,
            available=tts_ok,
            model_id=tts.model_id,
            reason=tts_reason,
        ),
        gemini_live=AiProviderStatus(
            name="gemini_live",
            available=live.available,
            model_id=live.model_id,
            reason=live.reason,
        ),
        notes=[
            "Audio and transcripts are not retained by EnatSafe after a request/session.",
            "AI never executes emergency actions or changes emergency status.",
            "Typed chat uses deterministic Amharic rules. Live voice uses Gemini when configured.",
            "Gemini Live sends voice data to Google after explicit consent.",
        ],
    )


@router.post("/transcribe", response_model=TranscribeResponse)
async def transcribe_audio(audio: UploadFile = File(...)) -> TranscribeResponse:
    raw = await audio.read()
    # Discard after processing; never write to disk.
    if len(raw) > MAX_AUDIO_BYTES:
        return TranscribeResponse(
            available=False,
            text=None,
            confidence=None,
            provider=get_speech_recognition_service().provider_name,
            model_id=get_speech_recognition_service().model_id,
            error="Audio is too large for this demonstration upload.",
            is_simulated=True,
            audio_retained=False,
        )
    if len(raw) == 0:
        return TranscribeResponse(
            available=False,
            text=None,
            confidence=None,
            provider=get_speech_recognition_service().provider_name,
            model_id=get_speech_recognition_service().model_id,
            error="Empty audio was uploaded. Nothing was transcribed.",
            is_simulated=True,
            audio_retained=False,
        )

    result = get_speech_recognition_service().transcribe(raw, audio.content_type)
    return TranscribeResponse(
        available=result.available,
        text=result.text,
        confidence=result.confidence,
        provider=result.provider,
        model_id=result.model_id,
        error=result.error,
        is_simulated=True,
        audio_retained=False,
    )


@router.post("/chat", response_model=ChatResponse)
def chat(payload: ChatRequest) -> ChatResponse:
    result = get_conversation_service().chat(payload.message, payload.history)
    return ChatResponse(
        available=result.available,
        reply_am=result.reply_am,
        intent=result.intent,
        requires_confirmation=result.requires_confirmation,
        provider=result.provider,
        model_id=result.model_id,
        error=result.error,
        is_simulated=True,
        executes_emergency_action=False,
    )


@router.post("/speak", response_model=SpeakResponse)
def speak(payload: SpeakRequest) -> SpeakResponse:
    result = get_speech_synthesis_service().speak(payload.text)
    return SpeakResponse(
        available=result.available,
        audio_base64=result.audio_base64,
        media_type=result.media_type,
        provider=result.provider,
        model_id=result.model_id,
        error=result.error,
        is_simulated=True,
        text_retained=False,
    )
