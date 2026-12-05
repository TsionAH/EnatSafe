import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

import {
  beginEmergencyEvent,
  cancelEmergencyEvent,
  confirmEmergencyEvent,
  recordContactNotification,
  recordLocationPreviewed,
  resolveEmergencyEvent,
  type EmergencyWorkflowDeps,
} from "./emergency-workflow.ts";
import type { EmergencyEvent, EmergencyEventStatus } from "./types.ts";
import { ApiClientError } from "./client.ts";
import {
  initialEmergency,
  isUiSafeEmergencyAction,
  reduceEmergency,
  reduceEmergencyForUi,
  type EmergencyAction,
  type EmergencyState,
} from "../emergency.ts";
import { matchPhrase } from "../phrases.ts";

type PatchCall = { eventId: string; status: EmergencyEventStatus };

function makeEvent(
  overrides: Partial<EmergencyEvent> & { status: EmergencyEventStatus },
): EmergencyEvent {
  return {
    id: overrides.id ?? "evt-1",
    user_id: overrides.user_id ?? "demo-user-1",
    status: overrides.status,
    created_at: overrides.created_at ?? "2026-01-01T00:00:00Z",
    resolved_at: overrides.resolved_at ?? null,
    is_simulated: true,
  };
}

function createHarness(starting: EmergencyState = initialEmergency) {
  let state = starting;
  let locked = false;
  const patches: PatchCall[] = [];
  const creates: number[] = [];
  let createImpl: () => Promise<{ event: EmergencyEvent; is_simulated: true }> = async () => ({
    event: makeEvent({ status: "HELP_REQUESTED" }),
    is_simulated: true,
  });
  let patchImpl: (
    eventId: string,
    status: EmergencyEventStatus,
  ) => Promise<{ event: EmergencyEvent; is_simulated: true }> = async (eventId, status) => ({
    event: makeEvent({ id: eventId, status }),
    is_simulated: true,
  });

  const deps: EmergencyWorkflowDeps = {
    getState: () => state,
    dispatch: (action: EmergencyAction) => {
      // Mirror production: UI dispatch cannot locally advance lifecycle statuses.
      state = reduceEmergencyForUi(state, action);
    },
    acquireRequestLock: () => {
      if (locked) {
        return false;
      }
      locked = true;
      return true;
    },
    releaseRequestLock: () => {
      locked = false;
    },
    createEmergencyEvent: async () => {
      creates.push(1);
      return createImpl();
    },
    patchEmergencyStatus: async (eventId, status) => {
      patches.push({ eventId, status });
      return patchImpl(eventId, status);
    },
  };

  return {
    deps,
    getState: () => state,
    getPatches: () => patches,
    getCreates: () => creates,
    setCreateImpl: (impl: typeof createImpl) => {
      createImpl = impl;
    },
    setPatchImpl: (impl: typeof patchImpl) => {
      patchImpl = impl;
    },
    setState: (next: EmergencyState) => {
      state = next;
    },
  };
}

const here = path.dirname(fileURLToPath(import.meta.url));

test("opening the emergency screen makes no API request", async () => {
  const harness = createHarness();
  assert.equal(harness.getState().status, "NONE");
  assert.equal(harness.getCreates().length, 0);
  assert.equal(harness.getPatches().length, 0);
});

test("Derash phrase recognition makes no API request", async () => {
  const harness = createHarness();
  const match = matchPhrase("I need help");
  assert.equal(match.intent, "REQUEST_HELP");
  assert.equal(harness.getCreates().length, 0);
  assert.equal(harness.getPatches().length, 0);
  assert.equal(harness.getState().status, "NONE");
});

test("explicit Begin creates exactly one event and stores the backend ID", async () => {
  const harness = createHarness();
  harness.setCreateImpl(async () => ({
    event: makeEvent({ id: "backend-evt-42", status: "HELP_REQUESTED" }),
    is_simulated: true,
  }));

  const result = await beginEmergencyEvent(harness.deps);
  assert.equal(result.ok, true);
  assert.equal(harness.getCreates().length, 1);
  assert.equal(harness.getState().status, "HELP_REQUESTED");
  assert.equal(harness.getState().eventId, "backend-evt-42");
  assert.equal(harness.getState().eventCreatedAt, "2026-01-01T00:00:00Z");
  assert.equal(harness.getState().eventIsSimulated, true);
});

test("duplicate Begin clicks do not create duplicate events", async () => {
  const harness = createHarness();
  let resolveCreate: ((value: { event: EmergencyEvent; is_simulated: true }) => void) | null =
    null;

  harness.setCreateImpl(
    () =>
      new Promise((resolve) => {
        resolveCreate = resolve;
      }),
  );

  const first = beginEmergencyEvent(harness.deps);
  const second = await beginEmergencyEvent(harness.deps);
  assert.equal(second.ok, false);
  assert.equal(harness.getCreates().length, 1);
  assert.match(harness.getState().requestError ?? "", /already in progress/i);

  resolveCreate?.({
    event: makeEvent({ id: "evt-once", status: "HELP_REQUESTED" }),
    is_simulated: true,
  });
  const firstResult = await first;
  assert.equal(firstResult.ok, true);
  assert.equal(harness.getCreates().length, 1);
  assert.equal(harness.getState().eventId, "evt-once");
});

test("resuming from USER_CONFIRMED only PATCHes DEMO_ALERT_CREATED", async () => {
  const harness = createHarness({
    ...initialEmergency,
    status: "USER_CONFIRMED",
    eventId: "evt-resume",
    eventCreatedAt: "2026-01-01T00:00:00Z",
    eventIsSimulated: true,
  });

  const result = await confirmEmergencyEvent(harness.deps);
  assert.equal(result.ok, true);
  assert.deepEqual(harness.getPatches(), [
    { eventId: "evt-resume", status: "DEMO_ALERT_CREATED" },
  ]);
  assert.equal(harness.getState().status, "DEMO_ALERT_CREATED");
});

test("confirmation calls USER_CONFIRMED before DEMO_ALERT_CREATED using the create event ID", async () => {
  const harness = createHarness({
    ...initialEmergency,
    status: "HELP_REQUESTED",
    eventId: "evt-from-create",
    eventCreatedAt: "2026-01-01T00:00:00Z",
    eventIsSimulated: true,
  });

  const pendingSamples: boolean[] = [];
  const originalDispatch = harness.deps.dispatch;
  harness.deps.dispatch = (action) => {
    originalDispatch(action);
    if (action.type === "applyBackendEvent" && action.event.status === "USER_CONFIRMED") {
      pendingSamples.push(harness.getState().pendingRequest);
    }
  };

  const result = await confirmEmergencyEvent(harness.deps);
  assert.equal(result.ok, true);
  assert.deepEqual(harness.getPatches(), [
    { eventId: "evt-from-create", status: "USER_CONFIRMED" },
    { eventId: "evt-from-create", status: "DEMO_ALERT_CREATED" },
  ]);
  assert.equal(harness.getState().status, "DEMO_ALERT_CREATED");
  assert.equal(harness.getState().pendingRequest, false);
  assert.ok(pendingSamples.every((pending) => pending === true));
});

test("failure of the first PATCH prevents the second PATCH", async () => {
  const harness = createHarness({
    ...initialEmergency,
    status: "HELP_REQUESTED",
    eventId: "evt-1",
    eventCreatedAt: "2026-01-01T00:00:00Z",
    eventIsSimulated: true,
  });
  harness.setPatchImpl(async () => {
    throw new ApiClientError("Confirm failed.", { status: 500, code: "server_error" });
  });

  const result = await confirmEmergencyEvent(harness.deps);
  assert.equal(result.ok, false);
  assert.deepEqual(harness.getPatches(), [{ eventId: "evt-1", status: "USER_CONFIRMED" }]);
  assert.equal(harness.getState().status, "HELP_REQUESTED");
  assert.equal(harness.getState().requestError, "Confirm failed.");
});

test("failure of the second PATCH does not falsely advance the UI", async () => {
  const harness = createHarness({
    ...initialEmergency,
    status: "HELP_REQUESTED",
    eventId: "evt-1",
    eventCreatedAt: "2026-01-01T00:00:00Z",
    eventIsSimulated: true,
  });
  harness.setPatchImpl(async (eventId, status) => {
    if (status === "USER_CONFIRMED") {
      return { event: makeEvent({ id: eventId, status: "USER_CONFIRMED" }), is_simulated: true };
    }
    throw new ApiClientError("Demo alert create failed.", {
      status: 500,
      code: "server_error",
    });
  });

  const result = await confirmEmergencyEvent(harness.deps);
  assert.equal(result.ok, false);
  assert.deepEqual(harness.getPatches(), [
    { eventId: "evt-1", status: "USER_CONFIRMED" },
    { eventId: "evt-1", status: "DEMO_ALERT_CREATED" },
  ]);
  assert.equal(harness.getState().status, "USER_CONFIRMED");
  assert.equal(harness.getState().requestError, "Demo alert create failed.");
});

test("location preview never sends coordinates and only patches after success sets kind", async () => {
  const harness = createHarness({
    ...initialEmergency,
    status: "DEMO_ALERT_CREATED",
    eventId: "evt-loc",
    eventCreatedAt: "2026-01-01T00:00:00Z",
    eventIsSimulated: true,
  });

  let capturedBody: unknown = null;
  harness.setPatchImpl(async (eventId, status) => {
    capturedBody = { status };
    return { event: makeEvent({ id: eventId, status }), is_simulated: true };
  });

  const result = await recordLocationPreviewed(harness.deps, "device");
  assert.equal(result.ok, true);
  assert.deepEqual(capturedBody, { status: "LOCATION_PREVIEWED" });
  assert.deepEqual(harness.getPatches(), [
    { eventId: "evt-loc", status: "LOCATION_PREVIEWED" },
  ]);
  assert.equal(harness.getState().status, "LOCATION_PREVIEWED");
  assert.equal(harness.getState().locationPreview, "device");
  assert.equal("latitude" in (capturedBody as object), false);
  assert.equal("longitude" in (capturedBody as object), false);
});

test("location preview PATCH failure does not set the preview kind", async () => {
  const harness = createHarness({
    ...initialEmergency,
    status: "DEMO_ALERT_CREATED",
    eventId: "evt-loc-fail",
    eventCreatedAt: "2026-01-01T00:00:00Z",
    eventIsSimulated: true,
    locationPreview: "none",
  });
  harness.setPatchImpl(async () => {
    throw new ApiClientError("Location status update failed.", {
      status: 500,
      code: "server_error",
    });
  });

  const result = await recordLocationPreviewed(harness.deps, "fictional");
  assert.equal(result.ok, false);
  assert.equal(harness.getState().status, "DEMO_ALERT_CREATED");
  assert.equal(harness.getState().locationPreview, "none");
  assert.equal(harness.getState().requestError, "Location status update failed.");
});

test("contact notification is only simulated via status patch with event ID", async () => {
  const harness = createHarness({
    ...initialEmergency,
    status: "LOCATION_PREVIEWED",
    locationPreview: "fictional",
    eventId: "evt-contact",
    eventCreatedAt: "2026-01-01T00:00:00Z",
    eventIsSimulated: true,
  });

  const result = await recordContactNotification(harness.deps);
  assert.equal(result.ok, true);
  assert.deepEqual(harness.getPatches(), [
    { eventId: "evt-contact", status: "DEMO_CONTACT_NOTIFICATION" },
  ]);
  assert.equal(harness.getState().status, "DEMO_CONTACT_NOTIFICATION");
  assert.equal(harness.getState().eventIsSimulated, true);
});

test("cancellation and resolution follow legal backend transitions with event IDs", async () => {
  const cancelHarness = createHarness({
    ...initialEmergency,
    status: "HELP_REQUESTED",
    eventId: "evt-cancel",
    eventCreatedAt: "2026-01-01T00:00:00Z",
    eventIsSimulated: true,
  });
  const cancelled = await cancelEmergencyEvent(cancelHarness.deps);
  assert.equal(cancelled.ok, true);
  assert.deepEqual(cancelHarness.getPatches(), [
    { eventId: "evt-cancel", status: "CANCELLED" },
  ]);
  assert.equal(cancelHarness.getState().status, "CANCELLED");

  const resolveHarness = createHarness({
    ...initialEmergency,
    status: "DEMO_ALERT_CREATED",
    eventId: "evt-resolve",
    eventCreatedAt: "2026-01-01T00:00:00Z",
    eventIsSimulated: true,
    resolveConfirmation: true,
  });
  const resolved = await resolveEmergencyEvent(resolveHarness.deps);
  assert.equal(resolved.ok, true);
  assert.deepEqual(resolveHarness.getPatches(), [
    { eventId: "evt-resolve", status: "RESOLVED" },
  ]);
  assert.equal(resolveHarness.getState().status, "RESOLVED");
});

test("failed network requests show honest errors and do not create false success states", async () => {
  const harness = createHarness();
  harness.setCreateImpl(async () => {
    throw new ApiClientError("Network request failed.", {
      status: null,
      code: "network_error",
    });
  });

  const result = await beginEmergencyEvent(harness.deps);
  assert.equal(result.ok, false);
  assert.equal(harness.getState().status, "NONE");
  assert.equal(harness.getState().eventId, null);
  assert.equal(harness.getState().requestError, "Network request failed.");
  assert.equal(harness.getState().pendingRequest, false);
});

test("controls are protected against overlapping requests and surface a requestError", async () => {
  const harness = createHarness({
    ...initialEmergency,
    status: "HELP_REQUESTED",
    eventId: "evt-1",
    eventCreatedAt: "2026-01-01T00:00:00Z",
    eventIsSimulated: true,
  });

  let firstPatchResolve:
    | ((value: { event: EmergencyEvent; is_simulated: true }) => void)
    | null = null;

  harness.setPatchImpl(async (eventId, status) => {
    if (status === "USER_CONFIRMED") {
      return new Promise((resolve) => {
        firstPatchResolve = resolve;
      });
    }
    return { event: makeEvent({ id: eventId, status }), is_simulated: true };
  });

  const first = confirmEmergencyEvent(harness.deps);
  await Promise.resolve();
  const overlappingCancel = await cancelEmergencyEvent(harness.deps);
  assert.equal(overlappingCancel.ok, false);
  assert.match(harness.getState().requestError ?? "", /already in progress/i);
  assert.equal(harness.getPatches().length, 1);
  assert.equal(harness.getState().pendingRequest, true);

  firstPatchResolve?.({
    event: makeEvent({ id: "evt-1", status: "USER_CONFIRMED" }),
    is_simulated: true,
  });
  const firstResult = await first;
  assert.equal(firstResult.ok, true);
  assert.deepEqual(harness.getPatches(), [
    { eventId: "evt-1", status: "USER_CONFIRMED" },
    { eventId: "evt-1", status: "DEMO_ALERT_CREATED" },
  ]);
});

test("UI-safe dispatch blocks local lifecycle status advances", () => {
  assert.equal(isUiSafeEmergencyAction({ type: "askResolve" }), true);
  assert.equal(isUiSafeEmergencyAction({ type: "requestHelp" }), false);
  assert.equal(isUiSafeEmergencyAction({ type: "confirmHelp" }), false);
  assert.equal(isUiSafeEmergencyAction({ type: "createDemoAlert" }), false);
  assert.equal(isUiSafeEmergencyAction({ type: "cancel" }), false);
  assert.equal(isUiSafeEmergencyAction({ type: "confirmResolve" }), false);

  const blocked = reduceEmergencyForUi(initialEmergency, { type: "requestHelp" });
  assert.equal(blocked.status, "NONE");
  assert.match(blocked.requestError ?? "", /demo service confirms/i);

  const applied = reduceEmergencyForUi(initialEmergency, {
    type: "applyBackendEvent",
    event: makeEvent({ id: "evt-ui", status: "HELP_REQUESTED" }),
  });
  assert.equal(applied.status, "HELP_REQUESTED");
  assert.equal(applied.eventId, "evt-ui");
});

test("emergency screen source does not create events on mount or import", () => {
  const screenPath = path.resolve(here, "../../features/emergency/emergency-screen.tsx");
  const source = readFileSync(screenPath, "utf8");
  assert.equal(source.includes("createEmergencyEvent"), false);
  assert.equal(source.includes("DEMO_CONTACTS"), false);
  assert.match(source, /loadContactsScreen/);
  assert.match(source, /beginEmergency/);
  assert.match(source, /actionsLocked/);
  assert.match(source, /disabled=\{actionsLocked/);
});

test("assistant REQUEST_HELP navigates without creating an emergency event", () => {
  const assistantPath = path.resolve(here, "../../features/assistant/assistant-screen.tsx");
  const source = readFileSync(assistantPath, "utf8");
  assert.equal(source.includes("createEmergencyEvent"), false);
  assert.equal(source.includes("beginEmergency"), false);
  assert.match(source, /REQUEST_HELP/);
  assert.match(source, /\/emergency/);
  assert.match(source, /DerashLiveVoice/);
  assert.equal(source.includes("Voice input is currently off"), false);

  const match = matchPhrase("I need help");
  assert.equal(match.intent, "REQUEST_HELP");
});

test("demo provider routes lifecycle changes through the API workflow helpers", () => {
  const providerPath = path.resolve(here, "../../features/demo/demo-provider.tsx");
  const source = readFileSync(providerPath, "utf8");
  assert.match(source, /reduceEmergencyForUi/);
  assert.match(source, /beginEmergencyEvent/);
  assert.match(source, /confirmEmergencyEvent/);
  assert.match(source, /synchronizeEmergencySession/);
  assert.match(source, /syncGenerationRef/);
  assert.match(source, /requireSyncReady/);
  assert.equal(source.includes("reduceEmergency("), false);
});

test("applyBackendEvent keepPending preserves busy state between confirm steps", () => {
  const confirmed = reduceEmergency(
    {
      ...initialEmergency,
      status: "HELP_REQUESTED",
      eventId: "evt-1",
      pendingRequest: true,
    },
    {
      type: "applyBackendEvent",
      event: makeEvent({ status: "USER_CONFIRMED" }),
      keepPending: true,
    },
  );
  assert.equal(confirmed.status, "USER_CONFIRMED");
  assert.equal(confirmed.pendingRequest, true);
});
