import assert from "node:assert/strict";
import test from "node:test";

import { initialEmergency, reduceEmergency } from "./emergency.ts";

test("opening the emergency screen starts in a neutral state", () => {
  assert.equal(initialEmergency.status, "NONE");
  assert.equal(initialEmergency.locationPreview, "none");
  assert.equal(initialEmergency.resolveConfirmation, false);
});

test("confirmation creates a demo alert and cancellation does not", () => {
  const requested = reduceEmergency(initialEmergency, { type: "requestHelp" });
  assert.equal(requested.status, "HELP_REQUESTED");

  const ignored = reduceEmergency(requested, { type: "previewNotification" });
  assert.equal(ignored.status, "HELP_REQUESTED");

  const created = reduceEmergency(requested, { type: "confirmHelp" });
  assert.equal(created.status, "DEMO_ALERT_CREATED");

  const cancelled = reduceEmergency(created, { type: "cancel" });
  assert.equal(cancelled.status, "CANCELLED");
  assert.equal(cancelled.locationPreview, "none");
});

test("opening the screen alone does not create an alert", () => {
  const unchanged = reduceEmergency(initialEmergency, { type: "previewNotification" });
  assert.equal(unchanged.status, "NONE");

  const confirmedTooEarly = reduceEmergency(initialEmergency, { type: "confirmHelp" });
  assert.equal(confirmedTooEarly.status, "NONE");
});

test("location preview and contact notice follow the allowed order", () => {
  const created = reduceEmergency(
    reduceEmergency(initialEmergency, { type: "requestHelp" }),
    { type: "confirmHelp" },
  );
  const previewed = reduceEmergency(created, { type: "previewFictionalLocation" });
  assert.equal(previewed.status, "LOCATION_PREVIEWED");
  assert.equal(previewed.locationPreview, "fictional");

  const noticed = reduceEmergency(previewed, { type: "previewNotification" });
  assert.equal(noticed.status, "DEMO_CONTACT_NOTIFICATION");
});

test("notification can be shown without a location preview", () => {
  const created = reduceEmergency(
    reduceEmergency(initialEmergency, { type: "requestHelp" }),
    { type: "confirmHelp" },
  );
  const noticed = reduceEmergency(created, { type: "previewNotification" });
  assert.equal(noticed.status, "DEMO_CONTACT_NOTIFICATION");
  assert.equal(noticed.locationPreview, "none");
});

test("resolve requires a separate confirmation and does nothing without an alert", () => {
  const unchanged = reduceEmergency(initialEmergency, { type: "confirmResolve" });
  assert.equal(unchanged.status, "NONE");

  const created = reduceEmergency(
    reduceEmergency(initialEmergency, { type: "requestHelp" }),
    { type: "confirmHelp" },
  );
  const asking = reduceEmergency(created, { type: "askResolve" });
  assert.equal(asking.status, "DEMO_ALERT_CREATED");
  assert.equal(asking.resolveConfirmation, true);

  const resolved = reduceEmergency(asking, { type: "confirmResolve" });
  assert.equal(resolved.status, "RESOLVED");
});

test("a second help request does not replace an open demonstration", () => {
  const created = reduceEmergency(
    reduceEmergency(initialEmergency, { type: "requestHelp" }),
    { type: "confirmHelp" },
  );
  const again = reduceEmergency(created, { type: "requestHelp" });
  assert.equal(again.status, "DEMO_ALERT_CREATED");
});

test("denied location stays before a preview and does not notify", () => {
  const created = reduceEmergency(
    reduceEmergency(initialEmergency, { type: "requestHelp" }),
    { type: "confirmHelp" },
  );
  const denied = reduceEmergency(created, { type: "markLocationUnavailable" });
  assert.equal(denied.status, "DEMO_ALERT_CREATED");
  assert.equal(denied.locationPreview, "unavailable");
});
