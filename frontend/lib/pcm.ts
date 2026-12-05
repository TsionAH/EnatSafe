/** Convert Float32 mono samples to little-endian PCM16 bytes. */
export function floatTo16BitPCM(input: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(input.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < input.length; i += 1) {
    const sample = Math.max(-1, Math.min(1, input[i] ?? 0));
    view.setInt16(i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
  return buffer;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i] ?? 0);
  }
  return btoa(binary);
}

export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Downsample mono Float32 audio to 16 kHz with simple averaging.
 * Gemini Live expects little-endian PCM16 at 16 kHz input.
 */
export function downsampleTo16k(input: Float32Array, inputSampleRate: number): Float32Array {
  if (inputSampleRate === 16000) {
    return input;
  }
  if (inputSampleRate <= 0 || input.length === 0) {
    return new Float32Array(0);
  }
  const ratio = inputSampleRate / 16000;
  const length = Math.floor(input.length / ratio);
  const result = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j += 1) {
      sum += input[j] ?? 0;
      count += 1;
    }
    result[i] = count > 0 ? sum / count : (input[start] ?? 0);
  }
  return result;
}

/** True when a PCM16 buffer has measurable energy (not near-silence). */
export function pcmHasEnergy(pcm: ArrayBuffer, threshold = 80): boolean {
  const view = new DataView(pcm);
  const samples = Math.floor(pcm.byteLength / 2);
  if (samples === 0) {
    return false;
  }
  let peak = 0;
  for (let i = 0; i < samples; i += 1) {
    peak = Math.max(peak, Math.abs(view.getInt16(i * 2, true)));
    if (peak >= threshold) {
      return true;
    }
  }
  return false;
}
