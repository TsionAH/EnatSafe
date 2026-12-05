"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui";
import {
  mapGeolocationError,
  readingFromPosition,
  type BrowserLocationState,
} from "@/lib/browser-geolocation";

type Props = {
  /** When true, request GPS once on mount (e.g. emergency flow entry). */
  requestOnMount?: boolean;
  title?: string;
};

export function BrowserLocationPanel({
  requestOnMount = false,
  title = "CURRENT BROWSER LOCATION",
}: Props) {
  const [state, setState] = useState<BrowserLocationState>({ status: "idle" });

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setState({
        status: "unavailable",
        message: "Geolocation is unavailable in this browser.",
      });
      return;
    }
    setState({ status: "loading" });
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setState({
          status: "available",
          reading: readingFromPosition(position),
        });
      },
      (error) => {
        setState(mapGeolocationError(error));
      },
      { enableHighAccuracy: false, maximumAge: 0, timeout: 10000 },
    );
  }, []);

  useEffect(() => {
    if (!requestOnMount) {
      return;
    }
    // Defer so permission request is not a synchronous setState-in-effect.
    const timer = window.setTimeout(() => {
      requestLocation();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [requestOnMount, requestLocation]);

  return (
    <section className="space-y-3 rounded-3xl border border-lavender bg-white p-5">
      <h2 className="text-lg font-semibold text-navy">{title}</h2>
      <p className="text-sm leading-6 text-ink">
        Your real browser GPS after permission — not the synthetic demo-site values.
        Coordinates stay on this device and are never sent to the backend or emergency reports.
      </p>
      <p className="text-sm font-medium text-navy">
        Status:{" "}
        {state.status === "idle"
          ? "Idle"
          : state.status === "loading"
            ? "Loading"
            : state.status === "available"
              ? "Available"
              : state.status === "permission_denied"
                ? "Permission Denied"
                : state.status === "timeout"
                  ? "Timeout"
                  : "Unavailable"}
      </p>
      <Button type="button" variant="quiet" onClick={requestLocation}>
        {state.status === "loading" ? "Getting location…" : "Refresh location"}
      </Button>
      {state.status === "loading" ? (
        <p role="status" aria-live="polite" className="text-sm text-navy">
          Requesting browser GPS permission / reading…
        </p>
      ) : null}
      {state.status === "available" ? (
        <dl className="grid gap-2 rounded-2xl bg-paper p-4 text-sm text-navy sm:grid-cols-2">
          <div>
            <dt className="font-semibold">Latitude</dt>
            <dd>{state.reading.latitude.toFixed(5)}</dd>
          </div>
          <div>
            <dt className="font-semibold">Longitude</dt>
            <dd>{state.reading.longitude.toFixed(5)}</dd>
          </div>
          <div>
            <dt className="font-semibold">Accuracy</dt>
            <dd>{Math.round(state.reading.accuracy)} meters</dd>
          </div>
          <div>
            <dt className="font-semibold">Last updated</dt>
            <dd>{new Date(state.reading.timestamp).toLocaleString()}</dd>
          </div>
        </dl>
      ) : null}
      {state.status === "permission_denied" ||
      state.status === "unavailable" ||
      state.status === "timeout" ? (
        <p role="alert" className="rounded-2xl bg-lavender px-4 py-3 text-sm text-navy">
          {state.message}
        </p>
      ) : null}
    </section>
  );
}
