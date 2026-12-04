import assert from "node:assert/strict";
import test from "node:test";

import { matchPhrase } from "./phrases.ts";

test("approved demonstration commands map to fixed intents", () => {
  assert.equal(matchPhrase("I need help.").intent, "REQUEST_HELP");
  assert.equal(matchPhrase("I am safe!").intent, "MARK_USER_SAFE");
  assert.equal(matchPhrase("Derash").intent, "OPEN_ASSISTANT");
  assert.equal(matchPhrase("Show support services").intent, "SHOW_SUPPORT_DIRECTORY");
  assert.equal(matchPhrase("Show trusted contacts").intent, "SHOW_TRUSTED_CONTACTS");
  assert.equal(matchPhrase("Show my location").intent, "SHARE_LOCATION_PREVIEW");
  assert.equal(matchPhrase("Show call options").intent, "SHOW_CALL_OPTIONS");
});

test("help request and safe marking require confirmation", () => {
  assert.equal(matchPhrase("I need help").requiresConfirmation, true);
  assert.equal(matchPhrase("I am safe").requiresConfirmation, true);
  assert.equal(matchPhrase("Derash").requiresConfirmation, false);
});

test("unlisted and partial phrases do not match", () => {
  for (const input of ["help", "SOS", "I'm scared", "I need", "call the police", "", "show me support options", "show my trusted contacts"]) {
    const result = matchPhrase(input);
    assert.equal(result.intent, "UNKNOWN");
    assert.equal(result.confidence, 0);
    assert.equal(result.matchedPhrase, null);
    assert.equal(result.requiresConfirmation, false);
  }
});

test("wake phrase is not a help request", () => {
  assert.notEqual(matchPhrase("Derash").intent, "REQUEST_HELP");
});
