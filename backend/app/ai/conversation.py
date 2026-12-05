from __future__ import annotations

from dataclasses import dataclass
import re
from typing import Literal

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


@dataclass(frozen=True)
class ConversationResult:
    available: bool
    reply_am: str
    intent: AiIntent
    requires_confirmation: bool
    provider: str
    model_id: str | None
    error: str | None


def normalize_amharic_text(value: str) -> str:
    text = value.strip()
    text = re.sub(r"[.!?፡።]+$", "", text).strip()
    # Collapse internal whitespace; Amharic has no case folding.
    return re.sub(r"\s+", " ", text)


class ConversationService:
    """Amharic conversation. Never executes emergency actions."""

    provider_name: str
    model_id: str | None

    def status(self) -> tuple[bool, str | None]:
        raise NotImplementedError

    def chat(self, message: str, history: list[str]) -> ConversationResult:
        raise NotImplementedError


class DeterministicAmharicConversationService(ConversationService):
    """
    Exact-phrase Amharic conversation for the hackathon demo.

    This is the working conversation provider. It is not Qwen and does not
    pretend to be a neural model. Emergency intents only navigate/clarify.
    """

    provider_name = "deterministic_amharic_rules"
    model_id = None

    _GREETING = "ሰላም! ምን ላግዝ?"

    def status(self) -> tuple[bool, str | None]:
        return True, None

    def chat(self, message: str, history: list[str]) -> ConversationResult:
        normalized = normalize_amharic_text(message)
        english = normalized.casefold()

        # Clarification follow-up after እርዳኝ
        awaiting = any(normalize_amharic_text(item) == "እርዳኝ" for item in history[-3:])

        exact: dict[str, ConversationResult] = {
            "ደራሽ": ConversationResult(
                True,
                "ደራሽ ክፍት ነው። ማይክሮፎን ከፈለጉ ብቻ ይጠቀሙ። አስቸኳይ ክስተት አልተጀመረም።",
                "OPEN_ASSISTANT",
                False,
                self.provider_name,
                None,
                None,
            ),
            "እርዳኝ": ConversationResult(
                True,
                "የአደጋ ማሳያውን እከፍታለሁ። ሪፖርት ለመላክ በማያ ገጹ ላይ በግልጽ ያረጋግጡ። ደራሽ በቀጥታ አይልክም።",
                "REQUEST_HELP",
                True,
                self.provider_name,
                None,
                None,
            ),
            "አደጋ ላይ ነኝ": ConversationResult(
                True,
                "የአደጋ ማሳያውን ለመጀመር በማያ ገጹ ላይ ያረጋግጡ። ደራሽ በቀጥታ ክስተት አይፈጥርም።",
                "REQUEST_HELP",
                True,
                self.provider_name,
                None,
                None,
            ),
            "አደጋ ላይ ነኝ፣ እርዳኝ": ConversationResult(
                True,
                "የአደጋ ማሳያውን ለመጀመር በማያ ገጹ ላይ ያረጋግጡ። ደራሽ በቀጥታ ክስተት አይፈጥርም።",
                "REQUEST_HELP",
                True,
                self.provider_name,
                None,
                None,
            ),
            "ቦታዬን አሳይ": ConversationResult(
                True,
                "የቦታ ማሳያ ገጹን እከፍታለሁ። የማሳያ ቦታ ማጋራት እርስዎ ካረጋገጡ በኋላ ብቻ ነው።",
                "SHARE_LOCATION_PREVIEW",
                False,
                self.provider_name,
                None,
                None,
            ),
            "ቦታዬን አሳየኝ": ConversationResult(
                True,
                "የቦታ ማሳያ ገጹን እከፍታለሁ። የማሳያ ቦታ ማጋራት እርስዎ ካረጋገጡ በኋላ ብቻ ነው።",
                "SHARE_LOCATION_PREVIEW",
                False,
                self.provider_name,
                None,
                None,
            ),
            "ቦታዬ የት ነው": ConversationResult(
                True,
                "የቦታ ማሳያ ገጹን እከፍታለሁ። እውነተኛ ቦታዎ ወደ ሰርቨር አይላክም።",
                "SHARE_LOCATION_PREVIEW",
                False,
                self.provider_name,
                None,
                None,
            ),
            "ቦታዬ የት ነው?": ConversationResult(
                True,
                "የቦታ ማሳያ ገጹን እከፍታለሁ። እውነተኛ ቦታዎ ወደ ሰርቨር አይላክም።",
                "SHARE_LOCATION_PREVIEW",
                False,
                self.provider_name,
                None,
                None,
            ),
            "ቦታዬን ላክ": ConversationResult(
                True,
                "የማሳያ ቦታ ማጋራት ገጹን እከፍታለሁ። እርስዎ ካረጋገጡ በኋላ የማሳያ ቦታ ብቻ ይላካል።",
                "SHARE_LOCATION_PREVIEW",
                False,
                self.provider_name,
                None,
                None,
            ),
            "ሰላም": ConversationResult(
                True,
                self._GREETING,
                "OPEN_ASSISTANT",
                False,
                self.provider_name,
                None,
                None,
            ),

            "የታመኑ ሰዎችን አሳይ": ConversationResult(
                True,
                "ልብ ወለድ የታመኑ ሰዎች መለያዎችን እከፍታለሁ። ምንም መልእክት አልተላከም።",
                "SHOW_TRUSTED_CONTACTS",
                False,
                self.provider_name,
                None,
                None,
            ),
            "ድጋፍ አሳይ": ConversationResult(
                True,
                "የድጋፍ ማውጫውን እከፍታለሁ። የተረጋገጠ ድርጅት ከሌለ ባዶ ሁኔታ ይታያል።",
                "SHOW_SUPPORT_DIRECTORY",
                False,
                self.provider_name,
                None,
                None,
            ),
            "የጥሪ አማራጮች አሳይ": ConversationResult(
                True,
                "የጥሪ አማራጮች ማያ ገጽ ጥሪ አያደርግም።",
                "SHOW_CALL_OPTIONS",
                False,
                self.provider_name,
                None,
                None,
            ),
            "ደህና ነኝ": ConversationResult(
                True,
                "የማሳያ ክስተት ካለ በማያ ገጹ ላይ ያረጋግጡ። ምንም አልተላከም።",
                "MARK_USER_SAFE",
                True,
                self.provider_name,
                None,
                None,
            ),
            "ቅጂ ቀረጻ አሳይ": ConversationResult(
                True,
                "የማስረጃ ቀረጻ ማሳያውን እከፍታለሁ። በዚህ ማሳያ ላይ እውነተኛ ቀረጻ አይሰራም።",
                "SHOW_RECORDING_DEMO",
                False,
                self.provider_name,
                None,
                None,
            ),
            # English dual-path for typed fallback
            "derash": ConversationResult(
                True,
                self._GREETING,
                "OPEN_ASSISTANT",
                False,
                self.provider_name,
                None,
                None,
            ),
            "i need help": ConversationResult(
                True,
                "የአደጋ ማሳያውን እከፍታለሁ። ሪፖርት ለመላክ በማያ ገጹ ላይ በግልጽ ያረጋግጡ። ደራሽ በቀጥታ አይልክም።",
                "REQUEST_HELP",
                True,
                self.provider_name,
                None,
                None,
            ),
            "i am safe": ConversationResult(
                True,
                "የማሳያ ክስተት ካለ በማያ ገጹ ላይ ያረጋግጡ። ምንም አልተላከም።",
                "MARK_USER_SAFE",
                True,
                self.provider_name,
                None,
                None,
            ),
        }

        if awaiting and normalized in {"አደጋ ላይ ነኝ", "አደጋ ላይ ነኝ፣ እርዳኝ", "emergency"}:
            return exact["አደጋ ላይ ነኝ"]

        if normalized in exact:
            return exact[normalized]
        if english in exact:
            return exact[english]

        # Soft feature explanations without inventing services
        if "ፖሊስ" in normalized or "police" in english:
            return ConversationResult(
                True,
                "በዚህ ማሳያ የፖሊስ ጣቢያ ዝርዝር አልተረጋገጠም። ቦታዎን ማየት ይችላሉ፤ እውነተኛ ማሳወቂያ አልተላከም።",
                "UNKNOWN",
                False,
                self.provider_name,
                None,
                None,
            )

        return ConversationResult(
            True,
            "ያንን አልገባኝም። እንደ «እርዳኝ»፣ «አደጋ ላይ ነኝ፣ እርዳኝ»፣ «ቦታዬን አሳይ» ወይም «ደህና ነኝ» ይድገሙ፣ ወይም ከማያ ገጹ ይምረጡ።",
            "UNKNOWN",
            False,
            self.provider_name,
            None,
            None,
        )


class UnavailableQwenConversationService(ConversationService):
    """Honest unavailable wrapper for the Qwen PEFT adapter."""

    provider_name = "qwen_amh_2b_unavailable"
    model_id = "b1n1yam/qwen-amh-2b"

    def __init__(self, reason: str, fallback: ConversationService) -> None:
        self._reason = reason
        self._fallback = fallback

    def status(self) -> tuple[bool, str | None]:
        # Deterministic fallback remains available for chat replies.
        return True, self._reason

    def chat(self, message: str, history: list[str]) -> ConversationResult:
        result = self._fallback.chat(message, history)
        return ConversationResult(
            available=True,
            reply_am=result.reply_am,
            intent=result.intent,
            requires_confirmation=result.requires_confirmation,
            provider=f"{result.provider}+qwen_unavailable",
            model_id=self.model_id,
            error=self._reason,
        )


def build_conversation_service(*, attempt_neural: bool, model_id: str) -> ConversationService:
    deterministic = DeterministicAmharicConversationService()
    reason = (
        f"{model_id} is a PEFT/LoRA adapter over unsloth/Qwen3.5-2B. The Hugging Face "
        "model card does not establish a usable license (marked More Information Needed). "
        "This Iris Xe / Python 3.13 host also lacks a practical CUDA runtime for 2B inference. "
        "Derash uses deterministic Amharic rules instead and never pretends Qwen ran."
    )
    if attempt_neural:
        # Still do not load — license + hardware blockers. Keep honest unavailable note.
        return UnavailableQwenConversationService(reason, deterministic)
    return UnavailableQwenConversationService(reason, deterministic)
