import assert from "node:assert/strict";
import test from "node:test";

import { matchPhrase } from "./phrases.ts";
import {
  applyConfirmSequence,
  canBeginEmergency,
  canCancelEmergency,
  initialEmergency,
  isDemoEventActive,
  isLegalEmergencyTransition,
  isUiSafeEmergencyAction,
  reduceEmergency,
  reduceEmergencyForUi,
  type EmergencyState,
} from "./emergency.ts";

function atStatus(status: EmergencyState["status"]): EmergencyState {
  if (status === "NONE") {
    return initialEmergency;
  }
  if (status === "HELP_REQUESTED") {
    return reduceEmergency(initialEmergency, { type: "requestHelp" });
  }
  if (status === "USER_CONFIRMED") {
    return reduceEmergency(reduceEmergency(initialEmergency, { type: "requestHelp" }), {
      type: "confirmHelp",
    });
  }
  if (status === "DEMO_ALERT_CREATED") {
    return applyConfirmSequence(reduceEmergency(initialEmergency, { type: "requestHelp" }));
  }
  if (status === "LOCATION_PREVIEWED") {
    return reduceEmergency(
      applyConfirmSequence(reduceEmergency(initialEmergency, { type: "requestHelp" })),
      { type: "previewFictionalLocation" },
    );
  }
  if (status === "DEMO_CONTACT_NOTIFICATION") {
    return reduceEmergency(
      applyConfirmSequence(reduceEmergency(initialEmergency, { type: "requestHelp" })),
      { type: "previewNotification" },
    );
  }
  if (status === "RESOLVED") {
    const active = applyConfirmSequence(reduceEmergency(initialEmergency, { type: "requestHelp" }));
    return reduceEmergency(reduceEmergency(active, { type: "askResolve" }), {
      type: "confirmResolve",
    });
  }
  return reduceEmergency(reduceEmergency(initialEmergency, { type: "requestHelp" }), {
    type: "cancel",
  });
}

const LEGAL_TRANSITIONS: Array<[EmergencyState["status"], EmergencyState["status"]]> = [
  ["HELP_REQUESTED", "USER_CONFIRMED"],
  ["HELP_REQUESTED", "CANCELLED"],
  ["USER_CONFIRMED", "DEMO_ALERT_CREATED"],
  ["USER_CONFIRMED", "CANCELLED"],
  ["DEMO_ALERT_CREATED", "LOCATION_PREVIEWED"],
  ["DEMO_ALERT_CREATED", "DEMO_CONTACT_NOTIFICATION"],
  ["DEMO_ALERT_CREATED", "RESOLVED"],
  ["DEMO_ALERT_CREATED", "CANCELLED"],
  ["LOCATION_PREVIEWED", "DEMO_CONTACT_NOTIFICATION"],
  ["LOCATION_PREVIEWED", "RESOLVED"],
  ["LOCATION_PREVIEWED", "CANCELLED"],
  ["DEMO_CONTACT_NOTIFICATION", "RESOLVED"],
  ["DEMO_CONTACT_NOTIFICATION", "CANCELLED"],
];

test("opening the emergency screen starts in a neutral UI-only state", () => {
  assert.equal(initialEmergency.status, "NONE");
  assert.equal(initialEmergency.locationPreview, "none");
  assert.equal(initialEmergency.resolveConfirmation, false);
  assert.equal(initialEmergency.pendingRequest, false);
  assert.equal(initialEmergency.eventId, null);
  assert.equal(initialEmergency.eventCreatedAt, null);
  assert.equal(initialEmergency.eventResolvedAt, null);
  assert.equal(initialEmergency.eventIsSimulated, null);
});

test("HELP_REQUESTED requires USER_CONFIRMED before DEMO_ALERT_CREATED", () => {
  const requested = reduceEmergency(initialEmergency, { type: "requestHelp" });
  assert.equal(requested.status, "HELP_REQUESTED");
  assert.equal(requested.eventId, null);

  const confirmed = reduceEmergency(requested, { type: "confirmHelp" });
  assert.equal(confirmed.status, "USER_CONFIRMED");
  assert.equal(isDemoEventActive(confirmed), false);

  const skipped = reduceEmergency(requested, { type: "createDemoAlert" });
  assert.equal(skipped.status, "HELP_REQUESTED");

  const created = reduceEmergency(confirmed, { type: "createDemoAlert" });
  assert.equal(created.status, "DEMO_ALERT_CREATED");
  assert.equal(isDemoEventActive(created), true);
});

test("confirm sequence applies USER_CONFIRMED then DEMO_ALERT_CREATED", () => {
  const requested = reduceEmergency(initialEmergency, { type: "requestHelp" });
  const created = applyConfirmSequence(requested);
  assert.equal(created.status, "DEMO_ALERT_CREATED");
  assert.equal(isLegalEmergencyTransition("HELP_REQUESTED", "USER_CONFIRMED"), true);
  assert.equal(isLegalEmergencyTransition("USER_CONFIRMED", "DEMO_ALERT_CREATED"), true);
  assert.equal(isLegalEmergencyTransition("HELP_REQUESTED", "DEMO_ALERT_CREATED"), false);
});

test("documented legal transitions succeed", () => {
  for (const [from, to] of LEGAL_TRANSITIONS) {
    const start = atStatus(from);
    let next: EmergencyState = start;
    if (to === "USER_CONFIRMED") {
      next = reduceEmergency(start, { type: "confirmHelp" });
    } else if (to === "DEMO_ALERT_CREATED") {
      next = reduceEmergency(start, { type: "createDemoAlert" });
    } else if (to === "LOCATION_PREVIEWED") {
      next = reduceEmergency(start, { type: "previewFictionalLocation" });
    } else if (to === "DEMO_CONTACT_NOTIFICATION") {
      next = reduceEmergency(start, { type: "previewNotification" });
    } else if (to === "CANCELLED") {
      next = reduceEmergency(start, { type: "cancel" });
    } else if (to === "RESOLVED") {
      next = reduceEmergency(reduceEmergency(start, { type: "askResolve" }), {
        type: "confirmResolve",
      });
    }
    assert.equal(next.status, to, `${from} -> ${to}`);
  }
});

test("invalid transitions leave state unchanged", () => {
  const requested = reduceEmergency(initialEmergency, { type: "requestHelp" });
  assert.equal(reduceEmergency(requested, { type: "previewNotification" }).status, "HELP_REQUESTED");
  assert.equal(reduceEmergency(requested, { type: "createDemoAlert" }).status, "HELP_REQUESTED");
  assert.equal(reduceEmergency(initialEmergency, { type: "confirmHelp" }).status, "NONE");
  assert.equal(reduceEmergency(initialEmergency, { type: "confirmResolve" }).status, "NONE");
});

test("terminal states are immutable", () => {
  for (const terminal of ["RESOLVED", "CANCELLED"] as const) {
    const state = atStatus(terminal);
    assert.equal(reduceEmergency(state, { type: "cancel" }).status, terminal);
    assert.equal(reduceEmergency(state, { type: "confirmHelp" }).status, terminal);
    assert.equal(reduceEmergency(state, { type: "createDemoAlert" }).status, terminal);
    assert.equal(reduceEmergency(state, { type: "requestHelp" }).status, "HELP_REQUESTED");
  }
});

test("cancellation is available for pending and active states only", () => {
  assert.equal(canCancelEmergency(atStatus("HELP_REQUESTED")), true);
  assert.equal(canCancelEmergency(atStatus("USER_CONFIRMED")), true);
  assert.equal(canCancelEmergency(atStatus("DEMO_ALERT_CREATED")), true);
  assert.equal(canCancelEmergency(atStatus("NONE")), false);
  assert.equal(canCancelEmergency(atStatus("RESOLVED")), false);
});

test("resolve requires separate explicit confirmation", () => {
  const created = applyConfirmSequence(reduceEmergency(initialEmergency, { type: "requestHelp" }));
  const withoutAsk = reduceEmergency(created, { type: "confirmResolve" });
  assert.equal(withoutAsk.status, "DEMO_ALERT_CREATED");

  const asking = reduceEmergency(created, { type: "askResolve" });
  assert.equal(asking.resolveConfirmation, true);
  const resolved = reduceEmergency(asking, { type: "confirmResolve" });
  assert.equal(resolved.status, "RESOLVED");
});

test("opening the screen alone does not create an alert", () => {
  assert.equal(reduceEmergency(initialEmergency, { type: "previewNotification" }).status, "NONE");
  assert.equal(reduceEmergency(initialEmergency, { type: "confirmHelp" }).status, "NONE");
  assert.equal(reduceEmergency(initialEmergency, { type: "createDemoAlert" }).status, "NONE");
});

test("notification can be shown without a location preview", () => {
  const created = applyConfirmSequence(reduceEmergency(initialEmergency, { type: "requestHelp" }));
  const noticed = reduceEmergency(created, { type: "previewNotification" });
  assert.equal(noticed.status, "DEMO_CONTACT_NOTIFICATION");
  assert.equal(noticed.locationPreview, "none");
});

test("denied location stays before a preview and does not notify", () => {
  const created = applyConfirmSequence(reduceEmergency(initialEmergency, { type: "requestHelp" }));
  const denied = reduceEmergency(created, { type: "markLocationUnavailable" });
  assert.equal(denied.status, "DEMO_ALERT_CREATED");
  assert.equal(denied.locationPreview, "unavailable");
});

test("a second help request does not replace an open demonstration", () => {
  const created = applyConfirmSequence(reduceEmergency(initialEmergency, { type: "requestHelp" }));
  const again = reduceEmergency(created, { type: "requestHelp" });
  assert.equal(again.status, "DEMO_ALERT_CREATED");
});

test("backend event fields are not fabricated by local transitions", () => {
  const created = applyConfirmSequence(reduceEmergency(initialEmergency, { type: "requestHelp" }));
  assert.equal(created.eventId, null);
  assert.equal(created.eventCreatedAt, null);
  assert.equal(created.eventResolvedAt, null);
  assert.equal(created.eventIsSimulated, null);
});

test("Derash phrase recognition alone does not activate an emergency event", () => {
  const match = matchPhrase("I need help");
  assert.equal(match.intent, "REQUEST_HELP");
  assert.equal(match.requiresConfirmation, true);
  // Phrase matching is pure: it does not call reduceEmergency or create state.
  assert.equal(initialEmergency.status, "NONE");
  assert.equal(isDemoEventActive(initialEmergency), false);
});

test("applyBackendEvent fills backend-owned fields from the API response", () => {
  const next = reduceEmergency(initialEmergency, {
    type: "applyBackendEvent",
    event: {
      id: "evt-9",
      user_id: "demo-user-1",
      status: "HELP_REQUESTED",
      created_at: "2026-04-01T08:00:00Z",
      resolved_at: null,
      is_simulated: true,
    },
  });
  assert.equal(next.status, "HELP_REQUESTED");
  assert.equal(next.eventId, "evt-9");
  assert.equal(next.eventCreatedAt, "2026-04-01T08:00:00Z");
  assert.equal(next.eventResolvedAt, null);
  assert.equal(next.eventIsSimulated, true);
  assert.equal(next.pendingRequest, false);
  assert.equal(next.requestError, null);
});

test("canBeginEmergency blocks while a request is in progress or sync is not ready", () => {
  const pending = { ...initialEmergency, pendingRequest: true };
  assert.equal(canBeginEmergency(pending), false);
  assert.equal(canBeginEmergency(initialEmergency), true);
  assert.equal(canBeginEmergency(initialEmergency, { syncReady: false }), false);
  assert.equal(canBeginEmergency(initialEmergency, { syncReady: true }), true);
});

test("production UI dispatch blocks local lifecycle transitions", () => {
  assert.equal(isUiSafeEmergencyAction({ type: "askResolve" }), true);
  assert.equal(isUiSafeEmergencyAction({ type: "dismissResolve" }), true);
  assert.equal(isUiSafeEmergencyAction({ type: "markLocationUnavailable" }), true);
  assert.equal(isUiSafeEmergencyAction({ type: "requestHelp" }), false);
  assert.equal(isUiSafeEmergencyAction({ type: "cancel" }), false);
  assert.equal(isUiSafeEmergencyAction({ type: "confirmResolve" }), false);

  const blocked = reduceEmergencyForUi(initialEmergency, { type: "requestHelp" });
  assert.equal(blocked.status, "NONE");
  assert.equal(blocked.eventId, null);
  assert.match(blocked.requestError ?? "", /demo service confirms/i);

  const fromApi = reduceEmergencyForUi(initialEmergency, {
    type: "applyBackendEvent",
    event: {
      id: "evt-api",
      user_id: "demo-user-1",
      status: "HELP_REQUESTED",
      created_at: "2026-04-02T00:00:00Z",
      resolved_at: null,
      is_simulated: true,
    },
  });
  assert.equal(fromApi.status, "HELP_REQUESTED");
  assert.equal(fromApi.eventId, "evt-api");
});

test("clearBackendEmergency resets backend-owned fields without inventing a terminal status", () => {
  const open = reduceEmergencyForUi(initialEmergency, {
    type: "applyBackendEvent",
    event: {
      id: "evt-clear",
      user_id: "demo-user-1",
      status: "HELP_REQUESTED",
      created_at: "2026-04-03T00:00:00Z",
      resolved_at: null,
      is_simulated: true,
    },
  });
  const cleared = reduceEmergencyForUi(open, { type: "clearBackendEmergency" });
  assert.equal(cleared.status, "NONE");
  assert.equal(cleared.eventId, null);
  assert.equal(cleared.eventCreatedAt, null);
  assert.equal(cleared.eventResolvedAt, null);
  assert.equal(cleared.eventIsSimulated, null);
  assert.equal(cleared.pendingRequest, false);
});

test("applyBackendEvent can keep pending across multi-step confirmation", () => {
  const next = reduceEmergency(
    { ...initialEmergency, status: "HELP_REQUESTED", eventId: "evt-1", pendingRequest: true },
    {
      type: "applyBackendEvent",
      event: {
        id: "evt-1",
        user_id: "demo-user-1",
        status: "USER_CONFIRMED",
        created_at: "2026-01-01T00:00:00Z",
        resolved_at: null,
        is_simulated: true,
      },
      keepPending: true,
    },
  );
  assert.equal(next.status, "USER_CONFIRMED");
  assert.equal(next.pendingRequest, true);
});
