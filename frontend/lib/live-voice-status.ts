/**
 * Distinct Derash Live UI states — never conflate mic denial with backend failure.
 */
export type LiveVoiceUiState =
  | "idle"
  | "consent_needed"
  | "permission_required"
  | "microphone_unavailable"
  | "connecting"
  | "microphone_active"
  | "listening"
  | "processing"
  | "speaking"
  | "connection_failed"
  | "voice_disabled";

export function liveVoiceStatusLabel(state: LiveVoiceUiState): string {
  switch (state) {
    case "idle":
      return "Voice ready. Grant consent, then tap the microphone to start.";
    case "consent_needed":
      return "Microphone permission required after consent. Check the consent box first.";
    case "permission_required":
      return "Microphone permission required. Allow access in the browser, then retry.";
    case "microphone_unavailable":
      return "Microphone unavailable. Check that a mic is connected, or use typed fallback.";
    case "connecting":
      return "Connecting to Derash…";
    case "microphone_active":
      return "Microphone active. Preparing capture…";
    case "listening":
      return "Listening. Speak in Amharic or English.";
    case "processing":
      return "Processing speech…";
    case "speaking":
      return "Speaking. Derash is responding.";
    case "connection_failed":
      return "Connection failed. Derash Live could not reach the backend or Gemini.";
    case "voice_disabled":
      return "Voice input disabled. You can use text input.";
    default:
      return "Voice status unknown.";
  }
}

export function classifyMicrophoneError(error: unknown): {
  state: Extract<
    LiveVoiceUiState,
    "permission_required" | "microphone_unavailable" | "connection_failed"
  >;
  message: string;
} {
  const name =
    error && typeof error === "object" && "name" in error
      ? String((error as { name?: string }).name)
      : "";
  const message =
    error instanceof Error ? error.message : "Microphone could not be started.";

  if (
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    /permission|denied|not allowed/i.test(message)
  ) {
    return {
      state: "permission_required",
      message: "Microphone permission denied. Allow the mic for this site, then retry.",
    };
  }
  if (
    name === "NotFoundError" ||
    name === "DevicesNotFoundError" ||
    /not found|no device|requested device/i.test(message)
  ) {
    return {
      state: "microphone_unavailable",
      message: "No microphone device was found. Connect a mic or use typed fallback.",
    };
  }
  if (name === "NotReadableError" || /readable|in use|busy/i.test(message)) {
    return {
      state: "microphone_unavailable",
      message: "Microphone is in use by another app. Close it and retry.",
    };
  }
  if (!globalThis.navigator?.mediaDevices?.getUserMedia) {
    return {
      state: "microphone_unavailable",
      message: "This browser does not support microphone capture.",
    };
  }
  return {
    state: "microphone_unavailable",
    message,
  };
}

export function classifyLiveConnectionError(
  code: string | undefined,
  message: string | undefined,
): { state: LiveVoiceUiState; message: string } {
  switch (code) {
    case "session_busy":
      return {
        state: "connection_failed",
        message:
          message ??
          "Another Derash Live session is already active. Press Stop, wait, then retry once.",
      };
    case "gemini_handshake_timeout":
      return {
        state: "connection_failed",
        message:
          message ??
          "Gemini Live handshake timed out. Stop any other session and retry once.",
      };
    case "quota_exceeded":
      return {
        state: "connection_failed",
        message: "Gemini quota/rate limit reached. Wait and retry, or use typed fallback.",
      };
    case "invalid_or_missing_api_key":
      return {
        state: "connection_failed",
        message: "Gemini API key is missing or invalid on the backend.",
      };
    case "consent_required":
      return {
        state: "consent_needed",
        message: message ?? "Consent is required before starting Live voice.",
      };
    case "unavailable":
      return {
        state: "connection_failed",
        message: message ?? "Gemini Live is unavailable on the backend.",
      };
    default:
      return {
        state: "connection_failed",
        message:
          message ?? "Gemini Live connection failed. You can retry or use typed fallback.",
      };
  }
}
