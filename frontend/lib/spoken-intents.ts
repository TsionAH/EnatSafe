import type { AiIntent } from "./api/ai.ts";

/**
 * Spoken Amharic intents derived only from recognized USER text.
 * Never derived from Derash/model speech.
 */
export type SpokenIntent =
  | "GREETING"
  | "GENERAL_HELP"
  | "LOCATION_REQUEST"
  | "EMERGENCY_HELP"
  | "UNKNOWN";

export type SpokenIntentMatch = {
  spoken: SpokenIntent;
  /** Existing app intent used for navigation / clarify UX. */
  appIntent: AiIntent;
  requiresConfirmation: boolean;
  /** Opens emergency UI immediately; never auto-submits a report. */
  opensEmergency: boolean;
};

function normalizeSpoken(value: string): string {
  return value
    .trim()
    .replace(/[.!?፡።]+$/g, "")
    .replace(/\s+/g, " ");
}

const LOCATION_PHRASES = [
  "ቦታዬ የት ነው",
  "ቦታዬ የት ነው?",
  "ቦታዬን አሳየኝ",
  "ቦታዬን አሳይ",
  "ቦታዬን ላክ",
  "ቦታ አሳይ",
  "show my location",
  "share my location",
] as const;

const EMERGENCY_PHRASES = [
  "አደጋ ላይ ነኝ",
  "አደጋ ላይ ነኝ፣ እርዳኝ",
  "እርዳኝ",
  "i need help",
  "help me",
  "emergency",
] as const;

const GREETING_PHRASES = ["ሰላም", "ሰላም ነሽ", "ሰላም ነህ", "hello", "hi"] as const;

const GENERAL_HELP_PHRASES = [
  "ዛሬ እንዴት ነሽ",
  "ዛሬ እንዴት ነህ",
  "ምን ላግዝ",
  "ምን ላግዝ?",
  "ምን ማድረግ አለብኝ",
  "ምን ማድረግ አለብኝ?",
] as const;

function includesPhrase(normalized: string, phrase: string): boolean {
  const target = normalizeSpoken(phrase);
  return normalized === target || normalized.includes(target);
}

/**
 * Match recognized user speech/text to a safe deterministic intent.
 * Prefer exact/allow-listed phrases; unknown never becomes emergency.
 */
export function matchSpokenIntent(userText: string): SpokenIntentMatch {
  const normalized = normalizeSpoken(userText);
  if (!normalized) {
    return {
      spoken: "UNKNOWN",
      appIntent: "UNKNOWN",
      requiresConfirmation: false,
      opensEmergency: false,
    };
  }

  const lower = normalized.toLowerCase();

  for (const phrase of LOCATION_PHRASES) {
    if (includesPhrase(normalized, phrase) || includesPhrase(lower, phrase)) {
      return {
        spoken: "LOCATION_REQUEST",
        appIntent: "SHARE_LOCATION_PREVIEW",
        requiresConfirmation: false,
        opensEmergency: false,
      };
    }
  }

  for (const phrase of EMERGENCY_PHRASES) {
    if (includesPhrase(normalized, phrase) || includesPhrase(lower, phrase)) {
      return {
        spoken: "EMERGENCY_HELP",
        // Navigate immediately; report submission still requires explicit confirm.
        appIntent: "REQUEST_HELP",
        requiresConfirmation: true,
        opensEmergency: true,
      };
    }
  }

  for (const phrase of GREETING_PHRASES) {
    if (includesPhrase(normalized, phrase) || includesPhrase(lower, phrase)) {
      return {
        spoken: "GREETING",
        appIntent: "OPEN_ASSISTANT",
        requiresConfirmation: false,
        opensEmergency: false,
      };
    }
  }

  for (const phrase of GENERAL_HELP_PHRASES) {
    if (includesPhrase(normalized, phrase) || includesPhrase(lower, phrase)) {
      return {
        spoken: "GENERAL_HELP",
        appIntent: "UNKNOWN",
        requiresConfirmation: false,
        opensEmergency: false,
      };
    }
  }

  return {
    spoken: "UNKNOWN",
    appIntent: "UNKNOWN",
    requiresConfirmation: false,
    opensEmergency: false,
  };
}
