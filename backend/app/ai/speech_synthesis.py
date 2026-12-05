from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class SynthesisResult:
    available: bool
    audio_base64: str | None
    media_type: str | None
    provider: str
    model_id: str | None
    error: str | None


class SpeechSynthesisService:
    provider_name: str
    model_id: str | None

    def status(self) -> tuple[bool, str | None]:
        raise NotImplementedError

    def speak(self, text: str) -> SynthesisResult:
        raise NotImplementedError


class UnavailableSpeechSynthesisService(SpeechSynthesisService):
    provider_name = "unavailable"
    model_id = "gheero-Leyu/amharic-omnivoice-tts"

    def __init__(self, reason: str) -> None:
        self._reason = reason

    def status(self) -> tuple[bool, str | None]:
        return False, self._reason

    def speak(self, text: str) -> SynthesisResult:
        del text
        return SynthesisResult(
            available=False,
            audio_base64=None,
            media_type=None,
            provider=self.provider_name,
            model_id=self.model_id,
            error=self._reason,
        )


def build_speech_synthesis_service(*, attempt: bool, model_id: str) -> SpeechSynthesisService:
    reason = (
        f"{model_id} (OmniVoice Amharic, Apache-2.0) needs CUDA (~3 GB VRAM) and the "
        "omnivoice package. This host has Intel Iris Xe without a usable CUDA torch "
        "stack, so speech synthesis stays unavailable rather than fabricating audio."
    )
    if attempt:
        return UnavailableSpeechSynthesisService(
            reason + " ENATSAFE_AI_ATTEMPT_TTS=1 was set, but the runtime still cannot load TTS."
        )
    return UnavailableSpeechSynthesisService(reason)
