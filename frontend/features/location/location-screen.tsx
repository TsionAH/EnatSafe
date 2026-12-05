"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { BrowserLocationPanel } from "@/features/location/browser-location-panel";
import { LocationPanel } from "@/features/location/location-panel";
import { DEMO_SITE_LOCATION } from "@/lib/demo-site-location";
import {
  createDemoLocationShareRequest,
  getDemoLocationShareRequest,
  getDemoSiteLocation,
  type DemoSiteLocation,
  type LocationShareResponse,
} from "@/lib/api/location-share";

type ShareFlow =
  | "IDLE"
  | "USER_CONFIRMED"
  | "REQUEST_SUBMITTED"
  | "ACCEPTED"
  | "REJECTED";

export function LocationScreen() {
  const [site, setSite] = useState<DemoSiteLocation | null>(null);
  const [siteError, setSiteError] = useState<string | null>(null);
  const [flow, setFlow] = useState<ShareFlow>("IDLE");
  const [busy, setBusy] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [result, setResult] = useState<LocationShareResponse | null>(null);

  useEffect(() => {
    void getDemoSiteLocation()
      .then((payload) => {
        setSite(payload);
        setSiteError(null);
      })
      .catch(() => {
        setSite({
          site_id: DEMO_SITE_LOCATION.siteId,
          label: DEMO_SITE_LOCATION.label,
          latitude: DEMO_SITE_LOCATION.latitude,
          longitude: DEMO_SITE_LOCATION.longitude,
          is_synthetic: true,
          is_simulated: true,
        });
        setSiteError("Backend site lookup failed; showing local DEMO LOCATION constants.");
      });
  }, []);

  async function submitShare() {
    setShareError(null);
    setBusy(true);
    setFlow("USER_CONFIRMED");
    try {
      setFlow("REQUEST_SUBMITTED");
      const created = await createDemoLocationShareRequest({ confirmed: true });
      setResult(created);
      setFlow(created.status);
    } catch (error) {
      setFlow("REJECTED");
      setShareError(
        error instanceof Error
          ? error.message
          : "Demo location-share request failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function refreshStatus() {
    if (!result?.request_id) {
      return;
    }
    setBusy(true);
    setShareError(null);
    try {
      const latest = await getDemoLocationShareRequest(result.request_id);
      setResult(latest);
      setFlow(latest.status);
    } catch (error) {
      setShareError(
        error instanceof Error ? error.message : "Status refresh failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-5 pb-8">
      <div>
        <h1 className="text-3xl font-semibold text-navy">ቦታ / Location</h1>
        <p className="mt-2 text-sm leading-6 text-ink">
          Simulated hackathon location-sharing only. This does not contact
          emergency services, police, SMS, or trusted contacts.
        </p>
      </div>

      <section className="space-y-3 rounded-3xl border border-lavender bg-white p-5">
        <h2 className="text-lg font-semibold text-navy">DEMO LOCATION (synthetic)</h2>
        <p className="text-sm leading-6 text-ink">
          Synthetic EnatSafe demo-site coordinates only. These are not your device GPS.
          They are the only values submitted to the demo backend after you confirm.
        </p>
        {siteError ? (
          <p role="status" className="rounded-2xl bg-lavender px-4 py-3 text-xs text-navy">
            {siteError}
          </p>
        ) : null}
        {site ? (
          <dl className="grid gap-2 rounded-2xl bg-paper p-4 text-sm text-navy">
            <div>
              <dt className="font-semibold">Label</dt>
              <dd>{site.label}</dd>
            </div>
            <div>
              <dt className="font-semibold">Site ID</dt>
              <dd>{site.site_id}</dd>
            </div>
            <div>
              <dt className="font-semibold">Coordinates</dt>
              <dd>
                {site.latitude.toFixed(6)}, {site.longitude.toFixed(6)}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-navy/70">Loading demo-site location…</p>
        )}
      </section>

      <BrowserLocationPanel title="YOUR BROWSER GPS (local only — not synthetic)" />

      <section className="space-y-3 rounded-3xl border border-lavender bg-white p-5">
        <h2 className="text-lg font-semibold text-navy">Demo location-share request</h2>
        <p className="text-sm leading-6 text-ink">
          Flow: IDLE → USER_CONFIRMED → REQUEST_SUBMITTED → ACCEPTED or REJECTED.
          Backend response is shown exactly; success is never fabricated in the UI.
        </p>
        <p className="text-sm font-medium text-navy">Status: {flow}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="button" variant="teal" disabled={busy || !site} onClick={() => void submitShare()}>
            Confirm &amp; submit DEMO LOCATION
          </Button>
          <Button
            type="button"
            variant="quiet"
            disabled={busy || !result}
            onClick={() => void refreshStatus()}
          >
            Refresh request status
          </Button>
          <Button
            type="button"
            variant="quiet"
            disabled={busy}
            onClick={() => {
              setFlow("IDLE");
              setResult(null);
              setShareError(null);
            }}
          >
            Retry / reset
          </Button>
        </div>
        {busy ? (
          <p role="status" className="text-sm text-navy">
            Contacting demo backend…
          </p>
        ) : null}
        {shareError ? (
          <p role="alert" className="rounded-2xl bg-lavender px-4 py-3 text-sm text-navy">
            {shareError}
          </p>
        ) : null}
        {result ? (
          <dl className="grid gap-2 rounded-2xl bg-paper p-4 text-sm text-navy">
            <div>
              <dt className="font-semibold">Request ID</dt>
              <dd>{result.request_id}</dd>
            </div>
            <div>
              <dt className="font-semibold">Timestamp</dt>
              <dd>{result.created_at}</dd>
            </div>
            <div>
              <dt className="font-semibold">Backend result</dt>
              <dd>{result.status}</dd>
            </div>
            <div>
              <dt className="font-semibold">Contacts emergency services</dt>
              <dd>{String(result.contacts_emergency_services)}</dd>
            </div>
            {result.reason ? (
              <div>
                <dt className="font-semibold">Reason</dt>
                <dd>{result.reason}</dd>
              </div>
            ) : null}
          </dl>
        ) : null}
      </section>

      <LocationPanel />
    </div>
  );
}
