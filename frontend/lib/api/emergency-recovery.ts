import { ApiClientError } from "./client.ts";
import { listEmergencyEvents } from "./resources.ts";
import type { EmergencyEvent } from "./types.ts";
import type { EmergencyAction } from "../emergency.ts";

/** Pending + active statuses that must be restored as the open workflow. */
export const OCCUPIED_EVENT_STATUSES = new Set<EmergencyEvent["status"]>([
  "HELP_REQUESTED",
  "USER_CONFIRMED",
  "DEMO_ALERT_CREATED",
  "LOCATION_PREVIEWED",
  "DEMO_CONTACT_NOTIFICATION",
]);

export const TERMINAL_EVENT_STATUSES = new Set<EmergencyEvent["status"]>([
  "RESOLVED",
  "CANCELLED",
]);

export type EmergencySyncStatus = "loading" | "ready" | "error";

/**
 * Synchronization is separate from emergency-event state.
 * lastTerminalEvent is informational only and never drives actionable workflow controls.
 */
export type EmergencySyncState = {
  status: EmergencySyncStatus;
  error: string | null;
  lastTerminalEvent: EmergencyEvent | null;
};

export const initialEmergencySync: EmergencySyncState = {
  status: "loading",
  error: null,
  lastTerminalEvent: null,
};

export type EmergencyRecoveryDeps = {
  dispatch: (action: EmergencyAction) => void;
  /** True only while this attempt is still the newest synchronization generation. */
  isCurrent: () => boolean;
  listEmergencyEvents?: typeof listEmergencyEvents;
};

export type EmergencyRecoveryResult = {
  openEvent: EmergencyEvent | null;
  lastTerminalEvent: EmergencyEvent | null;
  /** False when a newer sync superseded this attempt before state updates. */
  applied: boolean;
};

function errorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return "Could not synchronize the demonstration event state with the demo service.";
}

function byCreatedAtDesc(a: EmergencyEvent, b: EmergencyEvent): number {
  return Date.parse(b.created_at) - Date.parse(a.created_at);
}

/** Select the single open pending/active event, if any. */
export function selectOpenEmergencyEvent(events: EmergencyEvent[]): EmergencyEvent | null {
  const open = events.filter((event) => OCCUPIED_EVENT_STATUSES.has(event.status));
  if (open.length === 0) {
    return null;
  }
  return [...open].sort(byCreatedAtDesc)[0] ?? null;
}

/**
 * Most recent terminal event for informational display after refresh.
 * Terminal events are not restored as active workflows.
 */
export function selectLastTerminalEvent(events: EmergencyEvent[]): EmergencyEvent | null {
  const terminals = events.filter((event) => TERMINAL_EVENT_STATUSES.has(event.status));
  if (terminals.length === 0) {
    return null;
  }
  return [...terminals].sort(byCreatedAtDesc)[0] ?? null;
}

function staleResult(): EmergencyRecoveryResult {
  return { openEvent: null, lastTerminalEvent: null, applied: false };
}

/**
 * Load backend events and restore or clear emergency state.
 * Dispatches only when `isCurrent()` is still true (generation guard).
 * Does not create events. Terminal-only / empty lists clear stale open state to NONE.
 */
export async function synchronizeEmergencySession(
  deps: EmergencyRecoveryDeps,
): Promise<EmergencyRecoveryResult> {
  const list = deps.listEmergencyEvents ?? listEmergencyEvents;
  try {
    const response = await list();
    if (!deps.isCurrent()) {
      return staleResult();
    }

    const openEvent = selectOpenEmergencyEvent(response.events);
    const lastTerminalEvent = selectLastTerminalEvent(response.events);

    if (!deps.isCurrent()) {
      return staleResult();
    }

    if (openEvent) {
      deps.dispatch({ type: "applyBackendEvent", event: openEvent });
      if (!deps.isCurrent()) {
        return staleResult();
      }
      return { openEvent, lastTerminalEvent: null, applied: true };
    }

    // Empty or terminal-only: clear any previously restored occupied workflow.
    deps.dispatch({ type: "clearBackendEmergency" });
    if (!deps.isCurrent()) {
      return staleResult();
    }
    return { openEvent: null, lastTerminalEvent, applied: true };
  } catch (error) {
    // Failures never dispatch emergency state; callers update sync error if still current.
    throw new Error(errorMessage(error));
  }
}
