import assert from "node:assert/strict";
import test from "node:test";

import { markUserSafeReply, shouldOpenResolvePrompt } from "./assistant-resolve.ts";

test("MARK_USER_SAFE cannot open the resolve prompt before sync is ready", () => {
  assert.equal(
    shouldOpenResolvePrompt({
      intent: "MARK_USER_SAFE",
      emergencyActive: true,
      syncStatus: "loading",
    }),
    false,
  );
  assert.equal(
    shouldOpenResolvePrompt({
      intent: "MARK_USER_SAFE",
      emergencyActive: true,
      syncStatus: "error",
    }),
    false,
  );
  assert.match(
    markUserSafeReply({ emergencyActive: true, syncStatus: "loading" }),
    /synchronizing/i,
  );
  assert.match(
    markUserSafeReply({ emergencyActive: true, syncStatus: "error" }),
    /synchronization failed/i,
  );
});

test("MARK_USER_SAFE opens the resolve prompt when sync is ready and a demo alert is active", () => {
  assert.equal(
    shouldOpenResolvePrompt({
      intent: "MARK_USER_SAFE",
      emergencyActive: true,
      syncStatus: "ready",
    }),
    true,
  );
  assert.equal(
    shouldOpenResolvePrompt({
      intent: "MARK_USER_SAFE",
      emergencyActive: false,
      syncStatus: "ready",
    }),
    false,
  );
  assert.equal(
    shouldOpenResolvePrompt({
      intent: "REQUEST_HELP",
      emergencyActive: true,
      syncStatus: "ready",
    }),
    false,
  );
  assert.match(
    markUserSafeReply({ emergencyActive: true, syncStatus: "ready" }),
    /Confirm on the emergency screen/,
  );
});
