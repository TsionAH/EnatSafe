import type { EmergencySyncStatus } from "./api/emergency-recovery.ts";
import type { Intent } from "./phrases.ts";

/**
 * Whether Derash may open the on-screen resolve confirmation prompt.
 * Never advances emergency status; only gates the UI-only askResolve action.
 */
export function shouldOpenResolvePrompt(options: {
  intent: Intent;
  emergencyActive: boolean;
  syncStatus: EmergencySyncStatus;
}): boolean {
  return (
    options.intent === "MARK_USER_SAFE" &&
    options.emergencyActive &&
    options.syncStatus === "ready"
  );
}

/** Derash reply for MARK_USER_SAFE, including sync-unavailable messaging. */
export function markUserSafeReply(options: {
  emergencyActive: boolean;
  syncStatus: EmergencySyncStatus;
}): string {
  if (options.syncStatus === "loading") {
    return "Demonstration status is still synchronizing. Wait until sync finishes before resolving. Nothing was sent.";
  }
  if (options.syncStatus === "error") {
    return "Demonstration synchronization failed. Open the emergency screen and retry sync before resolving. Nothing was sent.";
  }
  if (options.emergencyActive) {
    return "A demo alert is on this device. Confirm on the emergency screen before it is marked resolved. Nothing is sent.";
  }
  return "There is no demo alert to resolve. No event was created.";
}
