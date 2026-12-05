"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { useDemo } from "@/features/demo/demo-provider";

type DeviceReading = {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: string;
};

function canPreviewLocation(status: string): boolean {
  return status === "DEMO_ALERT_CREATED" || status === "LOCATION_PREVIEWED";
}

export function LocationPanel() {
  const { emergency, sync, dispatch, previewLocationStatus } = useDemo();
  const [message, setMessage] = useState(
    "Location is not requested yet. A preview stays on this screen and is not sent.",
  );
  const [reading, setReading] = useState<DeviceReading | null>(null);
  const busy = emergency.pendingRequest;
  const syncReady = sync.status === "ready";
  const canPreview = canPreviewLocation(emergency.status) && syncReady;
  const actionsLocked = !syncReady || busy;

  async function recordPreview(kind: "fictional" | "device") {
    if (!canPreview) {
      dispatch({
        type: "setRequestError",
        message: "Location preview is only available during an active demo alert.",
      });
      return { ok: false as const, message: "Location preview is only available during an active demo alert." };
    }
    return previewLocationStatus(kind);
  }

  function markUnavailable() {
    if (!canPreview) {
      dispatch({
        type: "setRequestError",
        message: "Location preview is only available during an active demo alert.",
      });
      return;
    }
    dispatch({ type: "markLocationUnavailable" });
  }

  function showFictional() {
    void (async () => {
      setMessage("Updating the simulated location preview…");
      const result = await recordPreview("fictional");
      if (!result.ok) {
        setMessage(result.message);
        return;
      }
      setReading(null);
      setMessage("Fictional sample. This is not your location, and it was not sent.");
    })();
  }

  function requestDeviceLocation() {
    if (!canPreview) {
      dispatch({
        type: "setRequestError",
        message: "Location preview is only available during an active demo alert.",
      });
      return;
    }
    if (!navigator.geolocation) {
      setMessage("Location is unavailable in this browser. The demonstration can continue without it.");
      markUnavailable();
      return;
    }
    setMessage("Requesting a browser location preview. Coordinates stay on this screen.");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextReading = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date(position.timestamp).toLocaleString(),
        };
        void (async () => {
          const result = await recordPreview("device");
          if (!result.ok) {
            setMessage(result.message);
            return;
          }
          // Coordinates remain component-local; never included in the status PATCH.
          setReading(nextReading);
          setMessage("Browser location is shown on this screen only. It was not sent.");
        })();
      },
      () => {
        setReading(null);
        setMessage(
          "Location permission was denied or is unavailable. Nothing was sent. You can continue without a location preview.",
        );
        markUnavailable();
      },
      { enableHighAccuracy: false, maximumAge: 0, timeout: 10000 },
    );
  }

  return (
    <section aria-labelledby="location-heading" className="rounded-3xl border border-lavender bg-white p-5">
      <h2 id="location-heading" className="text-xl font-semibold text-navy">
        Location preview
      </h2>
      <p className="mt-2 text-sm leading-6 text-ink" aria-live="polite">
        {message}
      </p>
      {emergency.requestError ? (
        <p role="alert" className="mt-3 rounded-2xl bg-lavender px-4 py-3 text-sm leading-6 text-navy">
          {emergency.requestError}
        </p>
      ) : null}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <Button
          type="button"
          variant="teal"
          disabled={actionsLocked || !canPreviewLocation(emergency.status)}
          onClick={showFictional}
        >
          Preview a fictional location
        </Button>
        <Button
          type="button"
          variant="quiet"
          disabled={actionsLocked || !canPreviewLocation(emergency.status)}
          onClick={requestDeviceLocation}
        >
          Use this browser&apos;s location
        </Button>
      </div>
      {emergency.locationPreview === "fictional" ? (
        <p className="mt-4 rounded-2xl bg-lavender px-4 py-3 text-sm leading-6 text-navy">
          Fictional sample area. No map is loaded. This sample is not your
          position and was not shared.
        </p>
      ) : null}
      {reading && emergency.locationPreview === "device" ? (
        <dl className="mt-4 grid gap-2 rounded-2xl bg-paper p-4 text-sm text-navy sm:grid-cols-2">
          <div>
            <dt className="font-semibold">Source</dt>
            <dd>This browser</dd>
          </div>
          <div>
            <dt className="font-semibold">Time</dt>
            <dd>{reading.timestamp}</dd>
          </div>
          <div>
            <dt className="font-semibold">Accuracy</dt>
            <dd>{Math.round(reading.accuracy)} meters</dd>
          </div>
          <div>
            <dt className="font-semibold">On-screen coordinates</dt>
            <dd>
              {reading.latitude.toFixed(5)}, {reading.longitude.toFixed(5)}
            </dd>
          </div>
        </dl>
      ) : null}
    </section>
  );
}
