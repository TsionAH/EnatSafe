import assert from "node:assert/strict";
import test from "node:test";

import {
  decideAfterTranscriptConfirm,
  emergencyConfirmPrompt,
  mapReportResponseToUi,
} from "./voice-emergency-flow.ts";

test("empty transcript never becomes emergency", () => {
  assert.equal(decideAfterTranscriptConfirm("").kind, "empty");
  assert.equal(decideAfterTranscriptConfirm("   ").kind, "empty");
});

test("confirmed Amharic help becomes emergency only after transcript confirm path", () => {
  const decision = decideAfterTranscriptConfirm("እርዳኝ");
  assert.equal(decision.kind, "emergency");
  if (decision.kind === "emergency") {
    assert.equal(decision.transcript, "እርዳኝ");
    assert.equal(decision.match.opensEmergency, true);
  }
});

test("ordinary greeting continues conversation", () => {
  const decision = decideAfterTranscriptConfirm("ሰላም");
  assert.equal(decision.kind, "conversation");
});

test("unclear text asks for clarification", () => {
  const decision = decideAfterTranscriptConfirm("asdf qwerty");
  assert.equal(decision.kind, "clarify");
});

test("emergency prompt never claims services were notified", () => {
  const prompt = emergencyConfirmPrompt("help me");
  assert.match(prompt, /demo emergency report/i);
  assert.match(prompt, /does not contact police/i);
});

test("mapReportResponseToUi never invents acceptance", () => {
  assert.equal(mapReportResponseToUi(null, true), "FAILED");
  assert.equal(mapReportResponseToUi("REJECTED", false), "REJECTED");
  assert.equal(mapReportResponseToUi("ACCEPTED", false), "ACCEPTED");
});
