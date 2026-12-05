import assert from "node:assert/strict";
import test from "node:test";

import { routeForIntent } from "./amharic-intents.ts";

test("Amharic emergency intent routes to emergency without implying auto-create", () => {
  assert.equal(routeForIntent("REQUEST_HELP"), "/emergency");
  assert.equal(routeForIntent("CLARIFY_HELP"), "/emergency");
  assert.equal(routeForIntent("SHOW_RECORDING_DEMO"), "/recording");
  assert.equal(routeForIntent("UNKNOWN"), null);
});

test("location intent navigates to location screen", () => {
  assert.equal(routeForIntent("SHARE_LOCATION_PREVIEW"), "/location");
});

test("clicking emergency intent path is immediate navigation only", () => {
  assert.equal(routeForIntent("REQUEST_HELP"), "/emergency");
});
