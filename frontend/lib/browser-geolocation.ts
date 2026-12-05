export type BrowserLocationStatus =
  | "idle"
  | "loading"
  | "available"
  | "permission_denied"
  | "unavailable"
  | "timeout";

export type BrowserLocationReading = {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: string;
};

export type BrowserLocationState =
  | { status: "idle" | "loading" }
  | { status: "available"; reading: BrowserLocationReading }
  | {
      status: "permission_denied" | "unavailable" | "timeout";
      message: string;
    };

/** Build a payload for local UI only — never send this object to the backend. */
export function readingFromPosition(position: GeolocationPosition): BrowserLocationReading {
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy,
    timestamp: new Date(position.timestamp).toISOString(),
  };
}

export function mapGeolocationError(error: GeolocationPositionError): BrowserLocationState {
  if (error.code === error.PERMISSION_DENIED) {
    return {
      status: "permission_denied",
      message: "Location permission denied. GPS stays on this device only; nothing was sent.",
    };
  }
  if (error.code === error.TIMEOUT) {
    return {
      status: "timeout",
      message: "Location request timed out. You can refresh or continue without GPS.",
    };
  }
  return {
    status: "unavailable",
    message: "Current location is unavailable. Nothing was sent.",
  };
}

/**
 * Assert helper for tests: emergency/report payloads must never carry browser GPS.
 */
export function payloadContainsBrowserCoordinates(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") {
    return false;
  }
  const record = payload as Record<string, unknown>;
  return (
    "latitude" in record ||
    "longitude" in record ||
    "coords" in record ||
    "accuracy" in record ||
    "gps" in record
  );
}
