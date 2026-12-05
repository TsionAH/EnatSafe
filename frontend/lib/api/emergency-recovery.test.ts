import assert from "node:assert/strict";
import test from "node:test";

import { ApiClientError } from "./client.ts";
import {
  selectLastTerminalEvent,
  selectOpenEmergencyEvent,
  synchronizeEmergencySession,
} from "./emergency-recovery.ts";
import type { EmergencyEvent, EmergencyEventStatus } from "./types.ts";
import {
  initialEmergency,
  isDemoEventActive,
  reduceEmergencyForUi,
  type EmergencyAction,
  type EmergencyState,
} from "../emergency.ts";

function makeEvent(
  overrides: Partial<EmergencyEvent> & { id: string; status: EmergencyEventStatus },
): EmergencyEvent {
  return {
    id: overrides.id,
    user_id: overrides.user_id ?? "demo-user-1",
    status: overrides.status,
    created_at: overrides.created_at ?? "2026-01-01T00:00:00Z",
    resolved_at: overrides.resolved_at ?? null,
    is_simulated: true,
  };
}

function createStateHarness(starting: EmergencyState = initialEmergency) {
  let state = starting;
  let generation = 1;
  const actions: EmergencyAction["type"][] = [];

  return {
    getState: () => state,
    getActions: () => actions,
    bumpGeneration: () => {
      generation += 1;
    },
    getGeneration: () => generation,
    deps: {
      dispatch: (action: EmergencyAction) => {
        actions.push(action.type);
        state = reduceEmergencyForUi(state, action);
      },
      isCurrent: () => generation === 1,
    },
    setIsCurrent: (value: boolean) => {
      generation = value ? 1 : 2;
    },
  };
}

test("selectOpenEmergencyEvent restores pending and active statuses only", () => {
  const events = [
    makeEvent({ id: "term", status: "RESOLVED", created_at: "2026-01-03T00:00:00Z" }),
    makeEvent({ id: "open", status: "LOCATION_PREVIEWED", created_at: "2026-01-02T00:00:00Z" }),
    makeEvent({ id: "old", status: "CANCELLED", created_at: "2026-01-01T00:00:00Z" }),
  ];
  const open = selectOpenEmergencyEvent(events);
  assert.equal(open?.id, "open");
  assert.equal(open?.status, "LOCATION_PREVIEWED");
});

test("selectLastTerminalEvent picks the most recent closed event", () => {
  const events = [
    makeEvent({ id: "older", status: "CANCELLED", created_at: "2026-01-01T00:00:00Z" }),
    makeEvent({ id: "newer", status: "RESOLVED", created_at: "2026-01-04T00:00:00Z" }),
  ];
  const terminal = selectLastTerminalEvent(events);
  assert.equal(terminal?.id, "newer");
  assert.equal(terminal?.status, "RESOLVED");
});

test("synchronizeEmergencySession restores an open HELP_REQUESTED event", async () => {
  const harness = createStateHarness();
  const result = await synchronizeEmergencySession({
    ...harness.deps,
    listEmergencyEvents: async () => ({
      events: [makeEvent({ id: "evt-help", status: "HELP_REQUESTED" })],
      is_simulated: true,
    }),
  });

  assert.equal(result.applied, true);
  assert.equal(result.openEvent?.id, "evt-help");
  assert.equal(harness.getState().status, "HELP_REQUESTED");
  assert.equal(harness.getState().eventId, "evt-help");
  assert.deepEqual(harness.getActions(), ["applyBackendEvent"]);
});

test("synchronizeEmergencySession restores USER_CONFIRMED for confirmation resume", async () => {
  const harness = createStateHarness();
  const result = await synchronizeEmergencySession({
    ...harness.deps,
    listEmergencyEvents: async () => ({
      events: [makeEvent({ id: "evt-confirmed", status: "USER_CONFIRMED" })],
      is_simulated: true,
    }),
  });

  assert.equal(result.applied, true);
  assert.equal(result.openEvent?.status, "USER_CONFIRMED");
  assert.equal(harness.getState().eventId, "evt-confirmed");
  assert.equal(result.lastTerminalEvent, null);
});

for (const status of [
  "DEMO_ALERT_CREATED",
  "LOCATION_PREVIEWED",
  "DEMO_CONTACT_NOTIFICATION",
] as const) {
  test(`synchronizeEmergencySession restores ${status} with backend event ID`, async () => {
    const harness = createStateHarness();
    const result = await synchronizeEmergencySession({
      ...harness.deps,
      listEmergencyEvents: async () => ({
        events: [makeEvent({ id: `evt-${status}`, status })],
        is_simulated: true,
      }),
    });

    assert.equal(result.applied, true);
    assert.equal(harness.getState().status, status);
    assert.equal(harness.getState().eventId, `evt-${status}`);
    assert.equal(isDemoEventActive(harness.getState()), true);
    assert.deepEqual(harness.getActions(), ["applyBackendEvent"]);
  });
}

test("empty event list after a previously restored open event clears stale state", async () => {
  const harness = createStateHarness({
    ...initialEmergency,
    status: "HELP_REQUESTED",
    eventId: "evt-stale",
    eventCreatedAt: "2026-01-01T00:00:00Z",
    eventIsSimulated: true,
  });

  const result = await synchronizeEmergencySession({
    ...harness.deps,
    listEmergencyEvents: async () => ({ events: [], is_simulated: true }),
  });

  assert.equal(result.applied, true);
  assert.equal(result.openEvent, null);
  assert.equal(result.lastTerminalEvent, null);
  assert.equal(harness.getState().status, "NONE");
  assert.equal(harness.getState().eventId, null);
  assert.equal(harness.getState().eventCreatedAt, null);
  assert.equal(harness.getState().eventResolvedAt, null);
  assert.equal(harness.getState().eventIsSimulated, null);
  assert.deepEqual(harness.getActions(), ["clearBackendEmergency"]);
});

test("terminal-only sync after a previously restored open event clears stale state and keeps terminal info", async () => {
  const harness = createStateHarness({
    ...initialEmergency,
    status: "USER_CONFIRMED",
    eventId: "evt-open-old",
    eventCreatedAt: "2026-01-02T00:00:00Z",
    eventIsSimulated: true,
  });

  const result = await synchronizeEmergencySession({
    ...harness.deps,
    listEmergencyEvents: async () => ({
      events: [
        makeEvent({ id: "evt-cancelled", status: "CANCELLED", created_at: "2026-01-05T00:00:00Z" }),
        makeEvent({ id: "evt-resolved", status: "RESOLVED", created_at: "2026-01-04T00:00:00Z" }),
      ],
      is_simulated: true,
    }),
  });

  assert.equal(result.applied, true);
  assert.equal(result.openEvent, null);
  assert.equal(result.lastTerminalEvent?.id, "evt-cancelled");
  assert.equal(result.lastTerminalEvent?.status, "CANCELLED");
  assert.equal(harness.getState().status, "NONE");
  assert.equal(harness.getState().eventId, null);
  assert.deepEqual(harness.getActions(), ["clearBackendEmergency"]);
});

test("synchronizeEmergencySession failure does not invent a local empty success state", async () => {
  const harness = createStateHarness({
    ...initialEmergency,
    status: "HELP_REQUESTED",
    eventId: "evt-keep",
  });
  await assert.rejects(
    () =>
      synchronizeEmergencySession({
        ...harness.deps,
        listEmergencyEvents: async () => {
          throw new ApiClientError("Network request failed.", {
            status: null,
            code: "network_error",
          });
        },
      }),
    /Network request failed/,
  );
  assert.equal(harness.getState().status, "HELP_REQUESTED");
  assert.equal(harness.getState().eventId, "evt-keep");
  assert.deepEqual(harness.getActions(), []);
});

test("synchronizeEmergencySession never creates events", async () => {
  let listed = 0;
  await synchronizeEmergencySession({
    dispatch: () => {
      // no-op
    },
    isCurrent: () => true,
    listEmergencyEvents: async () => {
      listed += 1;
      return { events: [], is_simulated: true };
    },
  });
  assert.equal(listed, 1);
});

test("older successful sync finishing after a newer sync is ignored", async () => {
  let state = initialEmergency;
  const currentGeneration = 2;
  const actions: EmergencyAction["type"][] = [];

  let resolveOlder: ((value: { events: EmergencyEvent[]; is_simulated: true }) => void) | null =
    null;

  const older = synchronizeEmergencySession({
    dispatch: (action) => {
      actions.push(action.type);
      state = reduceEmergencyForUi(state, action);
    },
    isCurrent: () => currentGeneration === 1,
    listEmergencyEvents: () =>
      new Promise((resolve) => {
        resolveOlder = resolve;
      }),
  });

  const newer = await synchronizeEmergencySession({
    dispatch: (action) => {
      actions.push(action.type);
      state = reduceEmergencyForUi(state, action);
    },
    isCurrent: () => currentGeneration === 2,
    listEmergencyEvents: async () => ({
      events: [makeEvent({ id: "evt-newer", status: "DEMO_ALERT_CREATED" })],
      is_simulated: true,
    }),
  });

  assert.equal(newer.applied, true);
  assert.equal(state.eventId, "evt-newer");
  assert.equal(state.status, "DEMO_ALERT_CREATED");

  resolveOlder?.({
    events: [makeEvent({ id: "evt-older", status: "HELP_REQUESTED" })],
    is_simulated: true,
  });
  const olderResult = await older;
  assert.equal(olderResult.applied, false);
  assert.equal(state.eventId, "evt-newer");
  assert.equal(state.status, "DEMO_ALERT_CREATED");
  assert.equal(actions.includes("clearBackendEmergency"), false);
  assert.deepEqual(
    actions.filter((type) => type === "applyBackendEvent"),
    ["applyBackendEvent"],
  );
});

test("newer sync remains authoritative when it finishes first", async () => {
  let state = initialEmergency;
  const currentGeneration = 2;
  const actions: EmergencyAction["type"][] = [];

  const newer = await synchronizeEmergencySession({
    dispatch: (action) => {
      actions.push(action.type);
      state = reduceEmergencyForUi(state, action);
    },
    isCurrent: () => currentGeneration === 2,
    listEmergencyEvents: async () => ({
      events: [makeEvent({ id: "evt-new", status: "LOCATION_PREVIEWED" })],
      is_simulated: true,
    }),
  });

  assert.equal(newer.applied, true);
  assert.equal(state.status, "LOCATION_PREVIEWED");

  const older = await synchronizeEmergencySession({
    dispatch: (action) => {
      actions.push(action.type);
      state = reduceEmergencyForUi(state, action);
    },
    isCurrent: () => currentGeneration === 1,
    listEmergencyEvents: async () => ({
      events: [makeEvent({ id: "evt-old", status: "HELP_REQUESTED" })],
      is_simulated: true,
    }),
  });

  assert.equal(older.applied, false);
  assert.equal(state.eventId, "evt-new");
  assert.equal(state.status, "LOCATION_PREVIEWED");
});

test("stale request cannot dispatch applyBackendEvent or clear state", async () => {
  const harness = createStateHarness({
    ...initialEmergency,
    status: "DEMO_CONTACT_NOTIFICATION",
    eventId: "evt-keep",
    eventIsSimulated: true,
  });
  harness.setIsCurrent(false);

  const result = await synchronizeEmergencySession({
    ...harness.deps,
    listEmergencyEvents: async () => ({
      events: [makeEvent({ id: "evt-stale", status: "HELP_REQUESTED" })],
      is_simulated: true,
    }),
  });

  assert.equal(result.applied, false);
  assert.deepEqual(harness.getActions(), []);
  assert.equal(harness.getState().eventId, "evt-keep");
  assert.equal(harness.getState().status, "DEMO_CONTACT_NOTIFICATION");
});

test("older failed sync cannot overwrite newer successful sync status", () => {
  let generation = 0;
  let syncStatus: "loading" | "ready" | "error" = "loading";

  function startAttempt() {
    const attempt = ++generation;
    return {
      succeed() {
        if (generation !== attempt) {
          return;
        }
        syncStatus = "ready";
      },
      fail() {
        if (generation !== attempt) {
          return;
        }
        syncStatus = "error";
      },
    };
  }

  const older = startAttempt();
  const newer = startAttempt();
  newer.succeed();
  older.fail();
  assert.equal(syncStatus, "ready");
});

test("older successful sync cannot overwrite newer failure status", () => {
  let generation = 0;
  let syncStatus: "loading" | "ready" | "error" = "loading";

  function startAttempt() {
    const attempt = ++generation;
    return {
      succeed() {
        if (generation !== attempt) {
          return;
        }
        syncStatus = "ready";
      },
      fail() {
        if (generation !== attempt) {
          return;
        }
        syncStatus = "error";
      },
    };
  }

  const older = startAttempt();
  const newer = startAttempt();
  newer.fail();
  older.succeed();
  assert.equal(syncStatus, "error");
});

test("stale clear attempt after list cannot wipe newer local state", async () => {
  let state: EmergencyState = {
    ...initialEmergency,
    status: "DEMO_ALERT_CREATED",
    eventId: "evt-live",
    eventCreatedAt: "2026-01-02T00:00:00Z",
    eventIsSimulated: true,
  };
  let current = true;
  const actions: EmergencyAction["type"][] = [];

  let resolveList: ((value: { events: EmergencyEvent[]; is_simulated: true }) => void) | null =
    null;
  const pending = synchronizeEmergencySession({
    dispatch: (action) => {
      actions.push(action.type);
      state = reduceEmergencyForUi(state, action);
    },
    isCurrent: () => current,
    listEmergencyEvents: () =>
      new Promise((resolve) => {
        resolveList = resolve;
      }),
  });

  current = false;
  resolveList?.({ events: [], is_simulated: true });
  const result = await pending;

  assert.equal(result.applied, false);
  assert.deepEqual(actions, []);
  assert.equal(state.status, "DEMO_ALERT_CREATED");
  assert.equal(state.eventId, "evt-live");
});
