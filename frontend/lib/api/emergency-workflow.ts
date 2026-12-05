import { ApiClientError } from "./client.ts";
import { createEmergencyEvent, patchEmergencyStatus } from "./resources.ts";
import type { EmergencyEvent, EmergencyEventStatus } from "./types.ts";
import {
  canBeginEmergency,
  canCancelEmergency,
  isDemoEventActive,
  type EmergencyAction,
  type EmergencyState,
  type LocationPreview,
} from "../emergency.ts";

export type EmergencyWorkflowDeps = {
  getState: () => EmergencyState;
  dispatch: (action: EmergencyAction) => void;
  /** Synchronous in-flight guard. Returns false when a request is already running. */
  acquireRequestLock: () => boolean;
  releaseRequestLock: () => void;
  createEmergencyEvent?: typeof createEmergencyEvent;
  patchEmergencyStatus?: typeof patchEmergencyStatus;
};

export type WorkflowResult =
  | { ok: true; event: EmergencyEvent }
  | { ok: false; message: string };

export type LocationWorkflowResult =
  | WorkflowResult
  | { ok: true; localOnly: true };

function errorMessage(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return "The demo service is unavailable. The demonstration status was not changed.";
}

function busyMessage(): string {
  return "A demonstration request is already in progress.";
}

function rejectLocked(deps: EmergencyWorkflowDeps): WorkflowResult {
  const message = busyMessage();
  // Keep the in-flight request's pending flag; only notify the conflicting caller.
  deps.dispatch({ type: "setRequestError", message, keepPending: true });
  return { ok: false, message };
}

async function patchAndApply(
  deps: EmergencyWorkflowDeps,
  eventId: string,
  status: EmergencyEventStatus,
  options: { keepPending?: boolean } = {},
): Promise<WorkflowResult> {
  const patch = deps.patchEmergencyStatus ?? patchEmergencyStatus;
  try {
    const response = await patch(eventId, status);
    deps.dispatch({
      type: "applyBackendEvent",
      event: response.event,
      keepPending: options.keepPending,
    });
    return { ok: true, event: response.event };
  } catch (error) {
    const message = errorMessage(error);
    deps.dispatch({ type: "setRequestError", message });
    return { ok: false, message };
  }
}

export async function beginEmergencyEvent(deps: EmergencyWorkflowDeps): Promise<WorkflowResult> {
  if (!deps.acquireRequestLock()) {
    return rejectLocked(deps);
  }

  try {
    const state = deps.getState();
    if (!canBeginEmergency(state)) {
      const message = state.pendingRequest
        ? busyMessage()
        : "A demonstration event is already open.";
      deps.dispatch({ type: "setRequestError", message, keepPending: state.pendingRequest });
      return { ok: false, message };
    }

    deps.dispatch({ type: "setRequestError", message: null });
    deps.dispatch({ type: "setPendingRequest", pending: true });

    const create = deps.createEmergencyEvent ?? createEmergencyEvent;
    try {
      const response = await create();
      deps.dispatch({ type: "applyBackendEvent", event: response.event });
      return { ok: true, event: response.event };
    } catch (error) {
      const message = errorMessage(error);
      deps.dispatch({ type: "setRequestError", message });
      return { ok: false, message };
    }
  } finally {
    deps.releaseRequestLock();
  }
}

export async function confirmEmergencyEvent(deps: EmergencyWorkflowDeps): Promise<WorkflowResult> {
  if (!deps.acquireRequestLock()) {
    return rejectLocked(deps);
  }

  try {
    const state = deps.getState();
    if (state.pendingRequest) {
      return rejectLocked(deps);
    }

    // Resume after refresh: USER_CONFIRMED already confirmed by the backend.
    if (state.status === "USER_CONFIRMED" && state.eventId) {
      deps.dispatch({ type: "setRequestError", message: null });
      deps.dispatch({ type: "setPendingRequest", pending: true });
      return patchAndApply(deps, state.eventId, "DEMO_ALERT_CREATED");
    }

    if (state.status !== "HELP_REQUESTED" || !state.eventId) {
      const message = "There is no pending demonstration event to confirm.";
      deps.dispatch({ type: "setRequestError", message });
      return { ok: false, message };
    }

    const eventId = state.eventId;
    deps.dispatch({ type: "setRequestError", message: null });
    deps.dispatch({ type: "setPendingRequest", pending: true });

    // Keep pending true across both PATCH steps so Cancel stays disabled.
    const confirmed = await patchAndApply(deps, eventId, "USER_CONFIRMED", {
      keepPending: true,
    });
    if (!confirmed.ok) {
      return confirmed;
    }

    return patchAndApply(deps, eventId, "DEMO_ALERT_CREATED");
  } finally {
    deps.releaseRequestLock();
  }
}

export async function cancelEmergencyEvent(deps: EmergencyWorkflowDeps): Promise<WorkflowResult> {
  if (!deps.acquireRequestLock()) {
    return rejectLocked(deps);
  }

  try {
    const state = deps.getState();
    if (state.pendingRequest) {
      return rejectLocked(deps);
    }
    if (!canCancelEmergency(state) || !state.eventId) {
      const message = "There is no cancellable demonstration event.";
      deps.dispatch({ type: "setRequestError", message });
      return { ok: false, message };
    }

    deps.dispatch({ type: "setRequestError", message: null });
    deps.dispatch({ type: "setPendingRequest", pending: true });
    return patchAndApply(deps, state.eventId, "CANCELLED");
  } finally {
    deps.releaseRequestLock();
  }
}

export async function resolveEmergencyEvent(deps: EmergencyWorkflowDeps): Promise<WorkflowResult> {
  if (!deps.acquireRequestLock()) {
    return rejectLocked(deps);
  }

  try {
    const state = deps.getState();
    if (state.pendingRequest) {
      return rejectLocked(deps);
    }
    if (!state.resolveConfirmation || !isDemoEventActive(state) || !state.eventId) {
      const message = "Resolve confirmation is required before resolving.";
      deps.dispatch({ type: "setRequestError", message });
      return { ok: false, message };
    }

    deps.dispatch({ type: "setRequestError", message: null });
    deps.dispatch({ type: "setPendingRequest", pending: true });
    return patchAndApply(deps, state.eventId, "RESOLVED");
  } finally {
    deps.releaseRequestLock();
  }
}

export async function recordLocationPreviewed(
  deps: EmergencyWorkflowDeps,
  kind: Exclude<LocationPreview, "none" | "unavailable">,
): Promise<LocationWorkflowResult> {
  if (!deps.acquireRequestLock()) {
    return rejectLocked(deps);
  }

  try {
    const state = deps.getState();
    if (state.pendingRequest) {
      return rejectLocked(deps);
    }

    // Already previewed: local kind only; no second status PATCH and no coordinates.
    if (state.status === "LOCATION_PREVIEWED") {
      deps.dispatch({ type: "setLocationPreview", preview: kind });
      return { ok: true, localOnly: true };
    }

    if (state.status !== "DEMO_ALERT_CREATED" || !state.eventId) {
      const message = "Location preview is only available during an active demo alert.";
      deps.dispatch({ type: "setRequestError", message });
      return { ok: false, message };
    }

    // Do not set the preview kind until the backend confirms LOCATION_PREVIEWED.
    deps.dispatch({ type: "setRequestError", message: null });
    deps.dispatch({ type: "setPendingRequest", pending: true });
    const patched = await patchAndApply(deps, state.eventId, "LOCATION_PREVIEWED");
    if (!patched.ok) {
      return patched;
    }
    deps.dispatch({ type: "setLocationPreview", preview: kind });
    return patched;
  } finally {
    deps.releaseRequestLock();
  }
}

export async function recordContactNotification(
  deps: EmergencyWorkflowDeps,
): Promise<WorkflowResult> {
  if (!deps.acquireRequestLock()) {
    return rejectLocked(deps);
  }

  try {
    const state = deps.getState();
    if (state.pendingRequest) {
      return rejectLocked(deps);
    }
    if (
      (state.status !== "DEMO_ALERT_CREATED" && state.status !== "LOCATION_PREVIEWED") ||
      !state.eventId
    ) {
      const message = "A simulated contact notice is not available yet.";
      deps.dispatch({ type: "setRequestError", message });
      return { ok: false, message };
    }

    deps.dispatch({ type: "setRequestError", message: null });
    deps.dispatch({ type: "setPendingRequest", pending: true });
    return patchAndApply(deps, state.eventId, "DEMO_CONTACT_NOTIFICATION");
  } finally {
    deps.releaseRequestLock();
  }
}
