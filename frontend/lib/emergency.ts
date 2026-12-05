/** Frontend emergency workflow state aligned with the backend status machine. */

import type { EmergencyEvent } from "./api/types.ts";

export type BackendEmergencyStatus =
  | "HELP_REQUESTED"
  | "USER_CONFIRMED"
  | "DEMO_ALERT_CREATED"
  | "LOCATION_PREVIEWED"
  | "DEMO_CONTACT_NOTIFICATION"
  | "RESOLVED"
  | "CANCELLED";

/** NONE is frontend-only: no local workflow has started. */
export type EmergencyStatus = "NONE" | BackendEmergencyStatus;

export type LocationPreview = "none" | "fictional" | "device" | "unavailable";

/**
 * Workflow status mirrors the backend after successful API responses.
 * UI-only fields: NONE, resolveConfirmation, pendingRequest, requestError, locationPreview.
 * Backend-owned fields are filled only from API responses.
 */
export type EmergencyState = {
  status: EmergencyStatus;
  locationPreview: LocationPreview;
  resolveConfirmation: boolean;
  pendingRequest: boolean;
  requestError: string | null;
  eventId: string | null;
  eventCreatedAt: string | null;
  eventResolvedAt: string | null;
  eventIsSimulated: boolean | null;
};

export type EmergencyAction =
  | { type: "requestHelp" }
  | { type: "confirmHelp" }
  | { type: "createDemoAlert" }
  | { type: "cancel" }
  | { type: "previewFictionalLocation" }
  | { type: "previewDeviceLocation" }
  | { type: "markLocationUnavailable" }
  | { type: "previewNotification" }
  | { type: "askResolve" }
  | { type: "confirmResolve" }
  | { type: "dismissResolve" }
  | { type: "setPendingRequest"; pending: boolean }
  | { type: "setRequestError"; message: string | null; keepPending?: boolean }
  | { type: "setLocationPreview"; preview: LocationPreview }
  | { type: "applyBackendEvent"; event: EmergencyEvent; keepPending?: boolean }
  /** Clears backend-owned fields after sync finds no pending/active event. */
  | { type: "clearBackendEmergency" };

/**
 * Actions that advance backend-owned status locally.
 * Production UI must not dispatch these; use the API workflow + applyBackendEvent.
 * Kept on the reducer for pure state-machine unit tests only.
 */
const LOCAL_LIFECYCLE_ACTIONS = new Set<EmergencyAction["type"]>([
  "requestHelp",
  "confirmHelp",
  "createDemoAlert",
  "cancel",
  "previewFictionalLocation",
  "previewDeviceLocation",
  "previewNotification",
  "confirmResolve",
]);

/** True when the action may safely be dispatched from production UI code. */
export function isUiSafeEmergencyAction(action: EmergencyAction): boolean {
  return !LOCAL_LIFECYCLE_ACTIONS.has(action.type);
}

/**
 * Production dispatch entry: blocks local lifecycle status advances.
 * Unit tests that exercise the transition table should call reduceEmergency directly.
 */
export function reduceEmergencyForUi(
  state: EmergencyState,
  action: EmergencyAction,
): EmergencyState {
  if (!isUiSafeEmergencyAction(action)) {
    return {
      ...state,
      requestError:
        "Demonstration status can only change after the demo service confirms it.",
    };
  }
  return reduceEmergency(state, action);
}

export const initialEmergency: EmergencyState = {
  status: "NONE",
  locationPreview: "none",
  resolveConfirmation: false,
  pendingRequest: false,
  requestError: null,
  eventId: null,
  eventCreatedAt: null,
  eventResolvedAt: null,
  eventIsSimulated: null,
};

const ACTIVE_DEMO_ALERT = new Set<EmergencyStatus>([
  "DEMO_ALERT_CREATED",
  "LOCATION_PREVIEWED",
  "DEMO_CONTACT_NOTIFICATION",
]);

const CAN_CANCEL = new Set<EmergencyStatus>([
  "HELP_REQUESTED",
  "USER_CONFIRMED",
  "DEMO_ALERT_CREATED",
  "LOCATION_PREVIEWED",
  "DEMO_CONTACT_NOTIFICATION",
]);

const LEGAL_TRANSITIONS: Record<BackendEmergencyStatus, ReadonlySet<BackendEmergencyStatus>> = {
  HELP_REQUESTED: new Set(["USER_CONFIRMED", "CANCELLED"]),
  USER_CONFIRMED: new Set(["DEMO_ALERT_CREATED", "CANCELLED"]),
  DEMO_ALERT_CREATED: new Set([
    "LOCATION_PREVIEWED",
    "DEMO_CONTACT_NOTIFICATION",
    "RESOLVED",
    "CANCELLED",
  ]),
  LOCATION_PREVIEWED: new Set(["DEMO_CONTACT_NOTIFICATION", "RESOLVED", "CANCELLED"]),
  DEMO_CONTACT_NOTIFICATION: new Set(["RESOLVED", "CANCELLED"]),
  RESOLVED: new Set(),
  CANCELLED: new Set(),
};

export function isDemoEventActive(state: EmergencyState): boolean {
  return ACTIVE_DEMO_ALERT.has(state.status);
}

export function canCancelEmergency(state: EmergencyState): boolean {
  return CAN_CANCEL.has(state.status);
}

export function isLegalEmergencyTransition(
  from: EmergencyStatus,
  to: BackendEmergencyStatus,
): boolean {
  if (from === "NONE") {
    return to === "HELP_REQUESTED";
  }
  return LEGAL_TRANSITIONS[from].has(to);
}

export function canBeginEmergency(
  state: EmergencyState,
  options: { syncReady?: boolean } = {},
): boolean {
  const syncReady = options.syncReady ?? true;
  return (
    syncReady &&
    !state.pendingRequest &&
    (state.status === "NONE" || state.status === "RESOLVED" || state.status === "CANCELLED")
  );
}

function resetCancelled(state: EmergencyState): EmergencyState {
  return {
    ...state,
    status: "CANCELLED",
    locationPreview: "none",
    resolveConfirmation: false,
    pendingRequest: false,
    requestError: null,
  };
}

export function reduceEmergency(
  state: EmergencyState,
  action: EmergencyAction,
): EmergencyState {
  switch (action.type) {
    case "setPendingRequest":
      return { ...state, pendingRequest: action.pending };
    case "setRequestError":
      return {
        ...state,
        requestError: action.message,
        pendingRequest: action.keepPending
          ? state.pendingRequest
          : action.message === null
            ? state.pendingRequest
            : false,
      };
    case "setLocationPreview":
      if (state.status !== "DEMO_ALERT_CREATED" && state.status !== "LOCATION_PREVIEWED") {
        return state;
      }
      return { ...state, locationPreview: action.preview, requestError: null };
    case "applyBackendEvent":
      return {
        ...state,
        status: action.event.status,
        eventId: action.event.id,
        eventCreatedAt: action.event.created_at,
        eventResolvedAt: action.event.resolved_at,
        eventIsSimulated: action.event.is_simulated,
        pendingRequest: action.keepPending ? true : false,
        requestError: null,
        resolveConfirmation:
          action.event.status === "RESOLVED" || action.event.status === "CANCELLED"
            ? false
            : state.resolveConfirmation,
        locationPreview:
          action.event.status === "CANCELLED" ? "none" : state.locationPreview,
      };
    case "clearBackendEmergency":
      // Sync authority: no occupied backend event. Does not invent CANCELLED/RESOLVED.
      return {
        ...initialEmergency,
      };
    case "requestHelp":
      // Local-only helper for pure state-machine tests. UI Begin uses the API workflow.
      if (
        state.status === "NONE" ||
        state.status === "RESOLVED" ||
        state.status === "CANCELLED"
      ) {
        return {
          status: "HELP_REQUESTED",
          locationPreview: "none",
          resolveConfirmation: false,
          pendingRequest: false,
          requestError: null,
          eventId: null,
          eventCreatedAt: null,
          eventResolvedAt: null,
          eventIsSimulated: null,
        };
      }
      return state;
    case "confirmHelp":
      if (state.status !== "HELP_REQUESTED") {
        return state;
      }
      return {
        ...state,
        status: "USER_CONFIRMED",
        resolveConfirmation: false,
        requestError: null,
      };
    case "createDemoAlert":
      if (state.status !== "USER_CONFIRMED") {
        return state;
      }
      return {
        ...state,
        status: "DEMO_ALERT_CREATED",
        resolveConfirmation: false,
        requestError: null,
      };
    case "cancel":
      if (!CAN_CANCEL.has(state.status)) {
        return state;
      }
      return resetCancelled(state);
    case "previewFictionalLocation":
      if (state.status !== "DEMO_ALERT_CREATED" && state.status !== "LOCATION_PREVIEWED") {
        return state;
      }
      return {
        ...state,
        status: "LOCATION_PREVIEWED",
        locationPreview: "fictional",
        requestError: null,
      };
    case "previewDeviceLocation":
      if (state.status !== "DEMO_ALERT_CREATED" && state.status !== "LOCATION_PREVIEWED") {
        return state;
      }
      return {
        ...state,
        status: "LOCATION_PREVIEWED",
        locationPreview: "device",
        requestError: null,
      };
    case "markLocationUnavailable":
      if (state.status !== "DEMO_ALERT_CREATED" && state.status !== "LOCATION_PREVIEWED") {
        return state;
      }
      if (state.status === "LOCATION_PREVIEWED") {
        return state;
      }
      return { ...state, locationPreview: "unavailable", requestError: null };
    case "previewNotification":
      if (state.status !== "DEMO_ALERT_CREATED" && state.status !== "LOCATION_PREVIEWED") {
        return state;
      }
      return { ...state, status: "DEMO_CONTACT_NOTIFICATION", requestError: null };
    case "askResolve":
      if (!isDemoEventActive(state)) {
        return state;
      }
      return { ...state, resolveConfirmation: true, requestError: null };
    case "dismissResolve":
      return { ...state, resolveConfirmation: false };
    case "confirmResolve":
      if (!state.resolveConfirmation || !isDemoEventActive(state)) {
        return state;
      }
      return {
        ...state,
        status: "RESOLVED",
        resolveConfirmation: false,
        pendingRequest: false,
        requestError: null,
      };
    default:
      return state;
  }
}

/** Applies the documented confirm path without skipping USER_CONFIRMED. */
export function applyConfirmSequence(state: EmergencyState): EmergencyState {
  return reduceEmergency(reduceEmergency(state, { type: "confirmHelp" }), {
    type: "createDemoAlert",
  });
}
