import { ApiClientError, getApiBaseUrl } from "./client.ts";

export type AiIntent =
  | "OPEN_ASSISTANT"
  | "REQUEST_HELP"
  | "CLARIFY_HELP"
  | "SHARE_LOCATION_PREVIEW"
  | "SHOW_CALL_OPTIONS"
  | "SHOW_TRUSTED_CONTACTS"
  | "SHOW_SUPPORT_DIRECTORY"
  | "MARK_USER_SAFE"
  | "SHOW_RECORDING_DEMO"
  | "UNKNOWN";

export type AiProviderStatus = {
  name: string;
  available: boolean;
  model_id: string | null;
  reason: string | null;
};

export type AiHealthResponse = {
  status: "ok" | "degraded" | "unavailable";
  is_simulated: boolean;
  speech_recognition: AiProviderStatus;
  conversation: AiProviderStatus;
  speech_synthesis: AiProviderStatus;
  gemini_live: AiProviderStatus;
  notes: string[];
};

export type ChatResponse = {
  available: boolean;
  reply_am: string;
  intent: AiIntent;
  requires_confirmation: boolean;
  provider: string;
  model_id: string | null;
  error: string | null;
  is_simulated: boolean;
  executes_emergency_action: false;
};

export type TranscribeResponse = {
  available: boolean;
  text: string | null;
  confidence: number | null;
  language: "am";
  provider: string;
  model_id: string | null;
  error: string | null;
  is_simulated: boolean;
  audio_retained: false;
};

export type SpeakResponse = {
  available: boolean;
  audio_base64: string | null;
  media_type: string | null;
  provider: string;
  model_id: string | null;
  error: string | null;
  is_simulated: boolean;
  text_retained: false;
};

export async function getAiHealth(): Promise<AiHealthResponse> {
  const response = await fetch(`${getApiBaseUrl()}/api/ai/health`);
  if (!response.ok) {
    throw new ApiClientError("AI health check failed.", { status: response.status });
  }
  return (await response.json()) as AiHealthResponse;
}

export async function postChat(
  message: string,
  history: string[] = [],
): Promise<ChatResponse> {
  const response = await fetch(`${getApiBaseUrl()}/api/ai/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ message, history }),
  });
  if (!response.ok) {
    throw new ApiClientError("Chat request failed.", { status: response.status });
  }
  return (await response.json()) as ChatResponse;
}

export async function postTranscribe(blob: Blob): Promise<TranscribeResponse> {
  const form = new FormData();
  form.append("audio", blob, "capture.webm");
  const response = await fetch(`${getApiBaseUrl()}/api/ai/transcribe`, {
    method: "POST",
    body: form,
  });
  if (!response.ok) {
    throw new ApiClientError("Transcription request failed.", { status: response.status });
  }
  return (await response.json()) as TranscribeResponse;
}

export async function postSpeak(text: string): Promise<SpeakResponse> {
  const response = await fetch(`${getApiBaseUrl()}/api/ai/speak`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!response.ok) {
    throw new ApiClientError("Speech request failed.", { status: response.status });
  }
  return (await response.json()) as SpeakResponse;
}
