import type { AiIntent } from "./api/ai.ts";

/** Map AI intents to in-app routes. Never creates emergency events. */
export function routeForIntent(intent: AiIntent): string | null {
  switch (intent) {
    case "REQUEST_HELP":
    case "CLARIFY_HELP":
      // Opens emergency UI only — never auto-submits a report.
      return "/emergency";
    case "SHARE_LOCATION_PREVIEW":
      return "/location";
    case "SHOW_TRUSTED_CONTACTS":
      return "/contacts";
    case "SHOW_SUPPORT_DIRECTORY":
      return "/support";
    case "SHOW_CALL_OPTIONS":
      return "/call-options";
    case "SHOW_RECORDING_DEMO":
      return "/recording";
    case "MARK_USER_SAFE":
      return "/emergency";
    default:
      return null;
  }
}
