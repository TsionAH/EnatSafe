import assert from "node:assert/strict";
import test from "node:test";

import {
  classifyLiveConnectionError,
  classifyMicrophoneError,
  liveVoiceStatusLabel,
} from "./live-voice-status.ts";

test("status labels distinguish mic denial from connection failure", () => {
  assert.match(liveVoiceStatusLabel("permission_required"), /Microphone permission/i);
  assert.match(liveVoiceStatusLabel("connection_failed"), /Connection failed/i);
  assert.equal(
    liveVoiceStatusLabel("voice_disabled").includes("Connection failed"),
    false,
  );
});

test("classifyMicrophoneError maps permission denial", () => {
  const result = classifyMicrophoneError(
    Object.assign(new Error("Permission denied"), { name: "NotAllowedError" }),
  );
  assert.equal(result.state, "permission_required");
});

test("classifyMicrophoneError maps missing device", () => {
  const result = classifyMicrophoneError(
    Object.assign(new Error("Requested device not found"), { name: "NotFoundError" }),
  );
  assert.equal(result.state, "microphone_unavailable");
});

test("classifyLiveConnectionError maps handshake timeout", () => {
  const result = classifyLiveConnectionError("gemini_handshake_timeout", undefined);
  assert.equal(result.state, "connection_failed");
  assert.match(result.message, /handshake timed out/i);
});
