import { matchSpokenIntent, type SpokenIntentMatch } from "./spoken-intents.ts";

/**
 * Voice → transcript confirm → optional emergency confirm → demo report.
 * A transcript alone never submits a report.
 */

export type TranscriptDecision =
  | { kind: "emergency"; match: SpokenIntentMatch; transcript: string }
  | { kind: "conversation"; match: SpokenIntentMatch; transcript: string }
  | { kind: "clarify"; match: SpokenIntentMatch; transcript: string }
  | { kind: "empty" };

export function decideAfterTranscriptConfirm(rawTranscript: string): TranscriptDecision {
  const transcript = rawTranscript.trim();
  if (!transcript) {
    return { kind: "empty" };
  }
  const match = matchSpokenIntent(transcript);
  if (match.opensEmergency && match.spoken === "EMERGENCY_HELP") {
    return { kind: "emergency", match, transcript };
  }
  if (match.spoken === "UNKNOWN") {
    return { kind: "clarify", match, transcript };
  }
  return { kind: "conversation", match, transcript };
}

export function emergencyConfirmPrompt(transcript: string): string {
  return (
    `You confirmed: “${transcript}”. ` +
    "This sounds like a request for emergency help. " +
    "Submit a demo emergency report to EnatSafe now? " +
    "This does not contact police, emergency services, or real people."
  );
}

export type ReportUiStatus = "SUBMITTING" | "ACCEPTED" | "REJECTED" | "FAILED";

export function mapReportResponseToUi(
  status: "ACCEPTED" | "REJECTED" | null,
  networkFailed: boolean,
): ReportUiStatus {
  if (networkFailed) {
    return "FAILED";
  }
  if (status === "ACCEPTED") {
    return "ACCEPTED";
  }
  if (status === "REJECTED") {
    return "REJECTED";
  }
  return "FAILED";
}
