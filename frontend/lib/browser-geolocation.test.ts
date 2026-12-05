import assert from "node:assert/strict";
import test from "node:test";

import {
  mapGeolocationError,
  payloadContainsBrowserCoordinates,
  readingFromPosition,
} from "./browser-geolocation.ts";

test("readingFromPosition copies browser coords for local display only", () => {
  const reading = readingFromPosition({
    coords: {
      latitude: 1.23,
      longitude: 4.56,
      accuracy: 12,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
      toJSON() {
        return {};
      },
    },
    timestamp: Date.parse("2026-01-01T00:00:00.000Z"),
    toJSON() {
      return {};
    },
  } as GeolocationPosition);
  assert.equal(reading.latitude, 1.23);
  assert.equal(reading.longitude, 4.56);
  assert.equal(reading.accuracy, 12);
});

test("mapGeolocationError covers denied timeout and unavailable", () => {
  const denied = mapGeolocationError({
    code: 1,
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
    message: "denied",
  } as GeolocationPositionError);
  assert.equal(denied.status, "permission_denied");

  const timeout = mapGeolocationError({
    code: 3,
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
    message: "timeout",
  } as GeolocationPositionError);
  assert.equal(timeout.status, "timeout");

  const unavailable = mapGeolocationError({
    code: 2,
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
    message: "unavailable",
  } as GeolocationPositionError);
  assert.equal(unavailable.status, "unavailable");
});

test("report payloads reject GPS keys", () => {
  assert.equal(payloadContainsBrowserCoordinates({ confirmed: true }), false);
  assert.equal(payloadContainsBrowserCoordinates({ latitude: 1 }), true);
});
