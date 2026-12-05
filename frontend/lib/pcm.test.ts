import assert from "node:assert/strict";
import test from "node:test";

import {
  arrayBufferToBase64,
  base64ToArrayBuffer,
  downsampleTo16k,
  floatTo16BitPCM,
  pcmHasEnergy,
} from "./pcm.ts";

test("PCM helpers round-trip base64", () => {
  const floats = new Float32Array([0, 0.5, -0.5]);
  const pcm = floatTo16BitPCM(floats);
  const encoded = arrayBufferToBase64(pcm);
  const decoded = base64ToArrayBuffer(encoded);
  assert.equal(decoded.byteLength, pcm.byteLength);
});

test("downsampleTo16k averages frames and preserves silence length math", () => {
  const input = new Float32Array(48000);
  for (let i = 0; i < input.length; i += 1) {
    input[i] = i % 2 === 0 ? 0.2 : -0.2;
  }
  const out = downsampleTo16k(input, 48000);
  assert.equal(out.length, 16000);
  assert.ok(Math.abs(out[0] ?? 0) > 0);
});

test("pcmHasEnergy detects near-silence versus speech-like peaks", () => {
  const silent = floatTo16BitPCM(new Float32Array(256));
  assert.equal(pcmHasEnergy(silent), false);
  const loud = floatTo16BitPCM(new Float32Array(256).map(() => 0.5));
  assert.equal(pcmHasEnergy(loud), true);
});
