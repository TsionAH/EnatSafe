export type EmergencyStatus =
  | "NONE"
  | "HELP_REQUESTED"
  | "DEMO_ALERT_CREATED"
  | "LOCATION_PREVIEWED"
  | "DEMO_CONTACT_NOTIFICATION"
  | "RESOLVED"
  | "CANCELLED";

export type LocationPreview = "none" | "fictional" | "device" | "unavailable";

export type EmergencyState = {
  status: EmergencyStatus;
  locationPreview: LocationPreview;
  resolveConfirmation: boolean;
};

export type EmergencyAction =
  | { type: "requestHelp" }
  | { type: "confirmHelp" }
  | { type: "cancel" }
  | { type: "previewFictionalLocation" }
  | { type: "previewDeviceLocation" }
  | { type: "markLocationUnavailable" }
  | { type: "previewNotification" }
  | { type: "askResolve" }
  | { type: "confirmResolve" }
  | { type: "dismissResolve" };

export const initialEmergency: EmergencyState = {
  status: "NONE",
  locationPreview: "none",
  resolveConfirmation: false,
};

const ACTIVE = new Set<EmergencyStatus>([
  "DEMO_ALERT_CREATED",
  "LOCATION_PREVIEWED",
  "DEMO_CONTACT_NOTIFICATION",
]);

const CAN_CANCEL = new Set<EmergencyStatus>([
  "HELP_REQUESTED",
  "DEMO_ALERT_CREATED",
  "LOCATION_PREVIEWED",
  "DEMO_CONTACT_NOTIFICATION",
]);

export function isDemoEventActive(state: EmergencyState): boolean {
  return ACTIVE.has(state.status);
}

function resetCancelled(): EmergencyState {
  return {
    status: "CANCELLED",
    locationPreview: "none",
    resolveConfirmation: false,
  };
}

export function reduceEmergency(
  state: EmergencyState,
  action: EmergencyAction,
): EmergencyState {
  switch (action.type) {
    case "requestHelp":
      if (
        state.status === "NONE" ||
        state.status === "RESOLVED" ||
        state.status === "CANCELLED"
      ) {
        return {
          status: "HELP_REQUESTED",
          locationPreview: "none",
          resolveConfirmation: false,
        };
      }
      return state;
    case "confirmHelp":
      if (state.status !== "HELP_REQUESTED") {
        return state;
      }
      return { ...state, status: "DEMO_ALERT_CREATED", resolveConfirmation: false };
    case "cancel":
      if (!CAN_CANCEL.has(state.status)) {
        return state;
      }
      return resetCancelled();
    case "previewFictionalLocation":
      if (state.status !== "DEMO_ALERT_CREATED" && state.status !== "LOCATION_PREVIEWED") {
        return state;
      }
      return { ...state, status: "LOCATION_PREVIEWED", locationPreview: "fictional" };
    case "previewDeviceLocation":
      if (state.status !== "DEMO_ALERT_CREATED" && state.status !== "LOCATION_PREVIEWED") {
        return state;
      }
      return { ...state, status: "LOCATION_PREVIEWED", locationPreview: "device" };
    case "markLocationUnavailable":
      if (state.status !== "DEMO_ALERT_CREATED" && state.status !== "LOCATION_PREVIEWED") {
        return state;
      }
      if (state.status === "LOCATION_PREVIEWED") {
        return state;
      }
      return { ...state, locationPreview: "unavailable" };
    case "previewNotification":
      if (state.status !== "DEMO_ALERT_CREATED" && state.status !== "LOCATION_PREVIEWED") {
        return state;
      }
      return { ...state, status: "DEMO_CONTACT_NOTIFICATION" };
    case "askResolve":
      if (!isDemoEventActive(state)) {
        return state;
      }
      return { ...state, resolveConfirmation: true };
    case "dismissResolve":
      return { ...state, resolveConfirmation: false };
    case "confirmResolve":
      if (!state.resolveConfirmation || !isDemoEventActive(state)) {
        return state;
      }
      return {
        status: "RESOLVED",
        locationPreview: state.locationPreview,
        resolveConfirmation: false,
      };
    default:
      return state;
  }
}
