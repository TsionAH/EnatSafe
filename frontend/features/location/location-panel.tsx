"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { useDemo } from "@/features/demo/demo-provider";
import { isDemoEventActive } from "@/lib/emergency";

type DeviceReading = {
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: string;
};

export function LocationPanel() {
  const { emergency, dispatch } = useDemo();
  const [message, setMessage] = useState(
    "Location is not requested yet. A preview stays on this screen and is not sent.",
  );
  const [reading, setReading] = useState<DeviceReading | null>(null);
  const [fictional, setFictional] = useState(false);

  function record(kind: "fictional" | "device" | "unavailable") {
    if (!isDemoEventActive(emergency) && emergency.status !== "DEMO_ALERT_CREATED") {
      return;
    }
    if (kind === "fictional") {
      dispatch({ type: "previewFictionalLocation" });
    } else if (kind === "device") {
      dispatch({ type: "previewDeviceLocation" });
    } else {
      dispatch({ type: "markLocationUnavailable" });
    }
  }

  function showFictional() {
    setFictional(true);
    setMessage("Fictional sample. This is not your location, and it was not sent.");
    record("fictional");
  }

  function requestDeviceLocation() {
    if (!navigator.geolocation) {
      setMessage("Location is unavailable in this browser. The demonstration can continue without it.");
      record("unavailable");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setReading({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date(position.timestamp).toLocaleString(),
        });
        setMessage("Browser location is shown on this screen only. It was not sent.");
        record("device");
      },
      () => {
        setReading(null);
        setMessage(
          "Location permission was denied or is unavailable. Nothing was sent. You can continue without a location preview.",
        );
        record("unavailable");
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
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <Button type="button" variant="teal" onClick={showFictional}>
          Preview a fictional location
        </Button>
        <Button type="button" variant="quiet" onClick={requestDeviceLocation}>
          Use this browser&apos;s location
        </Button>
      </div>
      {fictional ? (
        <p className="mt-4 rounded-2xl bg-lavender px-4 py-3 text-sm leading-6 text-navy">
          Fictional sample area. No map is loaded. This sample is not your
          position and was not shared.
        </p>
      ) : null}
      {reading ? (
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
