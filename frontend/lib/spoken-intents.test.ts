import assert from "node:assert/strict";
import test from "node:test";

import { matchSpokenIntent } from "./spoken-intents.ts";
import { routeForIntent } from "./amharic-intents.ts";
import { isDemoSiteCoordinate, DEMO_SITE_LOCATION } from "./demo-site-location.ts";
import { payloadContainsBrowserCoordinates } from "./browser-geolocation.ts";

test("location phrases map to SHARE_LOCATION_PREVIEW and /location", () => {
  for (const phrase of ["ቦታዬ የት ነው?", "ቦታዬን አሳየኝ", "ቦታዬን ላክ", "ቦታዬን አሳይ"]) {
    const match = matchSpokenIntent(phrase);
    assert.equal(match.spoken, "LOCATION_REQUEST");
    assert.equal(match.appIntent, "SHARE_LOCATION_PREVIEW");
    assert.equal(match.opensEmergency, false);
    assert.equal(routeForIntent(match.appIntent), "/location");
  }
});

test("help phrases open emergency immediately but still require report confirmation", () => {
  for (const phrase of ["እርዳኝ", "i need help", "help me", "አደጋ ላይ ነኝ", "emergency"]) {
    const match = matchSpokenIntent(phrase);
    assert.equal(match.spoken, "EMERGENCY_HELP");
    assert.equal(match.appIntent, "REQUEST_HELP");
    assert.equal(match.opensEmergency, true);
    assert.equal(match.requiresConfirmation, true);
    assert.equal(routeForIntent(match.appIntent), "/emergency");
  }
});

test("greetings and ordinary questions do not open emergency", () => {
  const hello = matchSpokenIntent("ሰላም");
  assert.equal(hello.spoken, "GREETING");
  assert.equal(hello.opensEmergency, false);
  assert.equal(routeForIntent(hello.appIntent), null);

  const general = matchSpokenIntent("ዛሬ እንዴት ነሽ?");
  assert.equal(general.spoken, "GENERAL_HELP");
  assert.equal(general.opensEmergency, false);
  assert.notEqual(general.appIntent, "REQUEST_HELP");
});

test("generic help words alone do not auto-submit a report", () => {
  const match = matchSpokenIntent("help me");
  assert.equal(match.opensEmergency, true);
  assert.equal(match.requiresConfirmation, true);
});

test("model-like assistant text is not treated as a user emergency phrase by itself", () => {
  const match = matchSpokenIntent("I can help you stay safe today");
  assert.equal(match.spoken, "UNKNOWN");
  assert.equal(match.opensEmergency, false);
});

test("demo report payload must not include browser GPS fields", () => {
  assert.equal(
    payloadContainsBrowserCoordinates({ confirmed: true, is_simulated: true }),
    false,
  );
  assert.equal(
    payloadContainsBrowserCoordinates({
      confirmed: true,
      is_simulated: true,
      latitude: 9.03,
    }),
    true,
  );
});

test("demo-site coordinates are exact and reject browser-like values", () => {
  assert.equal(
    isDemoSiteCoordinate(DEMO_SITE_LOCATION.latitude, DEMO_SITE_LOCATION.longitude),
    true,
  );
  assert.equal(isDemoSiteCoordinate(9.03, 38.74), false);
});
