from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class TranscriptionResult:
    available: bool
    text: str | None
    confidence: float | None
    provider: str
    model_id: str | None
    error: str | None


class SpeechRecognitionService:
    """Convert Amharic speech to text. Implementations must not persist audio."""

    provider_name: str
    model_id: str | None

    def status(self) -> tuple[bool, str | None]:
        raise NotImplementedError

    def transcribe(self, audio_bytes: bytes, content_type: str | None) -> TranscriptionResult:
        raise NotImplementedError


class UnavailableSpeechRecognitionService(SpeechRecognitionService):
    """Default ASR provider used when hardware/runtime cannot load SaarAI ASR."""

    provider_name = "unavailable"
    model_id = "SaarAI/Amharic-ASR-v3"

    def __init__(self, reason: str) -> None:
        self._reason = reason

    def status(self) -> tuple[bool, str | None]:
        return False, self._reason

    def transcribe(self, audio_bytes: bytes, content_type: str | None) -> TranscriptionResult:
        del audio_bytes, content_type
        return TranscriptionResult(
            available=False,
            text=None,
            confidence=None,
            provider=self.provider_name,
            model_id=self.model_id,
            error=self._reason,
        )


class AttemptSaarAiSpeechRecognitionService(SpeechRecognitionService):
    """
    Attempts to load SaarAI/Amharic-ASR-v3.

    On this hackathon machine the attempt fails honestly (Python 3.13, no CUDA,
    missing torch/transformers/kenlm). Never invents a transcript.
    """

    provider_name = "saarai_amharic_asr_v3"
    model_id = "SaarAI/Amharic-ASR-v3"

    def __init__(self) -> None:
        self._pipeline = None
        self._load_error: str | None = None
        self._try_load()

    def _try_load(self) -> None:
        try:
            import torch  # noqa: F401
            from transformers import pipeline
        except Exception as exc:  # pragma: no cover - environment dependent
            self._load_error = (
                "SaarAI/Amharic-ASR-v3 could not load: torch/transformers missing "
                f"({exc}). Python 3.13 and no CUDA GPU also block KenLM/pyctcdecode "
                "and GPU inference on this machine."
            )
            return
        try:
            device = 0 if __import__("torch").cuda.is_available() else -1
            self._pipeline = pipeline(
                "automatic-speech-recognition",
                model=self.model_id,
                device=device,
            )
        except Exception as exc:  # pragma: no cover - environment dependent
            self._load_error = f"SaarAI/Amharic-ASR-v3 load failed: {exc}"
            self._pipeline = None

    def status(self) -> tuple[bool, str | None]:
        if self._pipeline is None:
            return False, self._load_error or "ASR model is unavailable."
        return True, None

    def transcribe(self, audio_bytes: bytes, content_type: str | None) -> TranscriptionResult:
        del content_type
        if not audio_bytes:
            return TranscriptionResult(
                available=False,
                text=None,
                confidence=None,
                provider=self.provider_name,
                model_id=self.model_id,
                error="Empty audio was uploaded. Nothing was transcribed.",
            )
        if self._pipeline is None:
            return TranscriptionResult(
                available=False,
                text=None,
                confidence=None,
                provider=self.provider_name,
                model_id=self.model_id,
                error=self._load_error or "ASR model is unavailable.",
            )
        # Real inference path reserved for configured GPU environments.
        return TranscriptionResult(
            available=False,
            text=None,
            confidence=None,
            provider=self.provider_name,
            model_id=self.model_id,
            error=(
                "ASR model object loaded but runtime inference is disabled on this "
                "CPU-only Iris Xe host to avoid silent failure and multi-minute hangs."
            ),
        )


def build_speech_recognition_service(
    *,
    attempt: bool,
    model_id: str,
) -> SpeechRecognitionService:
    if not attempt:
        return UnavailableSpeechRecognitionService(
            "SaarAI/Amharic-ASR-v3 is not loaded. This host has ~16 GB RAM, "
            "Intel Iris Xe (no CUDA), and Python 3.13. The model needs "
            "transformers/torch, preferably CUDA, and KenLM (Python <= 3.12). "
            "Set ENATSAFE_AI_ATTEMPT_ASR=1 only on a supported runtime."
        )
    service = AttemptSaarAiSpeechRecognitionService()
    service.model_id = model_id  # type: ignore[misc]
    return service
