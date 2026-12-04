export type Intent =
  | "OPEN_ASSISTANT"
  | "REQUEST_HELP"
  | "SHARE_LOCATION_PREVIEW"
  | "SHOW_CALL_OPTIONS"
  | "SHOW_TRUSTED_CONTACTS"
  | "SHOW_SUPPORT_DIRECTORY"
  | "MARK_USER_SAFE"
  | "UNKNOWN";

export type PhraseMatch = {
  intent: Intent;
  confidence: 0 | 1;
  requiresConfirmation: boolean;
  source: "text";
  matchedPhrase: string | null;
  isSimulated: true;
};

type PhraseRule = {
  intent: Exclude<Intent, "UNKNOWN">;
  requiresConfirmation: boolean;
};

/** Full phrases only, after normalization. No fuzzy or partial matching. */
const PHRASE_TABLE: Record<string, PhraseRule> = {
  derash: { intent: "OPEN_ASSISTANT", requiresConfirmation: false },
  "i need help": { intent: "REQUEST_HELP", requiresConfirmation: true },
  "show my location": { intent: "SHARE_LOCATION_PREVIEW", requiresConfirmation: false },
  "show call options": { intent: "SHOW_CALL_OPTIONS", requiresConfirmation: false },
  "show trusted contacts": { intent: "SHOW_TRUSTED_CONTACTS", requiresConfirmation: false },
  "show support services": {
    intent: "SHOW_SUPPORT_DIRECTORY",
    requiresConfirmation: false,
  },
  "i am safe": { intent: "MARK_USER_SAFE", requiresConfirmation: true },
};

export const APPROVED_PHRASES = Object.keys(PHRASE_TABLE);

export function normalizePhrase(input: string): string {
  return input.trim().toLowerCase().replace(/[.!?]+$/u, "").trim();
}

export function matchPhrase(input: string): PhraseMatch {
  const normalized = normalizePhrase(input);
  const rule = PHRASE_TABLE[normalized];

  if (!rule) {
    return {
      intent: "UNKNOWN",
      confidence: 0,
      requiresConfirmation: false,
      source: "text",
      matchedPhrase: null,
      isSimulated: true,
    };
  }

  return {
    intent: rule.intent,
    confidence: 1,
    requiresConfirmation: rule.requiresConfirmation,
    source: "text",
    matchedPhrase: normalized,
    isSimulated: true,
  };
}
