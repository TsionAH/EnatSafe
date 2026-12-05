"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { BrowserLocationPanel } from "@/features/location/browser-location-panel";
import { LocationPanel } from "@/features/location/location-panel";
import { useDemo } from "@/features/demo/demo-provider";
import {
  loadContactsScreen,
  type ReadScreenResult,
} from "@/lib/api/read-screens";
import type { DemoContactsResponse } from "@/lib/api/types";
import {
  submitConfirmedDemoEmergencyReport,
  type EmergencyReportResponse,
} from "@/lib/api/emergency-reports";
import { DEMO_ALERT_LABEL, PROTOTYPE_DISCLOSURE } from "@/lib/disclosure";
import {
  canBeginEmergency,
  canCancelEmergency,
  isDemoEventActive,
  type LocationPreview,
} from "@/lib/emergency";
import { simulatedContactNoticeAudience } from "@/lib/simulated-contact-notice";
import { payloadContainsBrowserCoordinates } from "@/lib/browser-geolocation";

type ContactsNoticeState =
  | { status: "loading" }
  | ReadScreenResult<DemoContactsResponse>;

type ReportUiState = "READY" | "SUBMITTING" | "ACCEPTED" | "REJECTED" | "FAILED";

function SimulatedContactNoticePreview({
  locationPreview,
}: {
  locationPreview: LocationPreview;
}) {
  const [contactsNotice, setContactsNotice] = useState<ContactsNoticeState>({
    status: "loading",
  });

  useEffect(() => {
    let cancelled = false;
    void loadContactsScreen().then((result) => {
      if (cancelled) {
        return;
      }
      setContactsNotice(result);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="rounded-2xl bg-lavender p-4 text-sm leading-6 text-navy">
      <p className="font-semibold">Simulated notice preview</p>
      {contactsNotice.status === "loading" ? (
        <p role="status" aria-live="polite" className="mt-2">
          Loading trusted-contact labels for this simulation…
        </p>
      ) : (
        <p className="mt-2">{simulatedContactNoticeAudience(contactsNotice)}</p>
      )}
      <p className="mt-2">
        {locationPreview === "none" || locationPreview === "unavailable"
          ? "No location details are shown here. Coordinates are never uploaded."
          : "A location preview exists only on this screen and was not included in a message."}
      </p>
      <p className="mt-2">{DEMO_ALERT_LABEL}</p>
      <p className="mt-2">
        This is a simulation only. No SMS, email, or message was sent to any person.
      </p>
    </div>
  );
}

export function EmergencyScreen() {
  const {
    emergency,
    sync,
    dispatch,
    retrySync,
    beginEmergency,
    confirmEmergency,
    cancelEmergency,
    resolveEmergency,
    previewContactNotice,
  } = useDemo();
  const active = isDemoEventActive(emergency);
  const busy = emergency.pendingRequest;
  const syncReady = sync.status === "ready";
  const syncLoading = sync.status === "loading";
  const syncFailed = sync.status === "error";
  const actionsLocked = !syncReady || busy;
  const canBegin = canBeginEmergency(emergency, { syncReady });
  const showBeginSection =
    emergency.status === "NONE" ||
    emergency.status === "RESOLVED" ||
    emergency.status === "CANCELLED";
  const showContactNotice = emergency.status === "DEMO_CONTACT_NOTIFICATION";

  const [reportState, setReportState] = useState<ReportUiState>("READY");
  const [report, setReport] = useState<EmergencyReportResponse | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);
  const submitLockRef = useRef(false);

  async function submitDemoReport() {
    if (submitLockRef.current || reportState === "SUBMITTING") {
      return;
    }
    submitLockRef.current = true;
    setReportError(null);
    setReportState("SUBMITTING");
    const payload = { confirmed: true, is_simulated: true as const };
    if (payloadContainsBrowserCoordinates(payload)) {
      setReportState("FAILED");
      setReportError("Browser GPS must never be included in a demo report payload.");
      submitLockRef.current = false;
      return;
    }
    try {
      const result = await submitConfirmedDemoEmergencyReport();
      setReport(result);
      setReportState(result.status);
      if (result.status === "ACCEPTED" && result.event_id) {
        // Refresh local emergency state from backend after accepted report.
        void retrySync();
      }
    } catch (error) {
      setReport(null);
      setReportState("FAILED");
      setReportError(
        error instanceof Error
          ? error.message
          : "Network or server error prevented confirmation.",
      );
    } finally {
      submitLockRef.current = false;
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-semibold text-forest">
          Emergency / SOS
        </h1>
        <p className="mt-2 max-w-2xl leading-7 text-ink">
          Emergency flow is open. GPS loads independently below. Submitting a report
          still requires your explicit confirmation. DERASH AI never submits for you.
        </p>
        <p className="mt-2 text-sm leading-6 text-ink/80">{PROTOTYPE_DISCLOSURE}</p>
      </div>

      <BrowserLocationPanel requestOnMount title="CURRENT BROWSER LOCATION (local only)" />

      <section className="space-y-3 rounded-3xl border border-lavender bg-white p-5">
        <h2 className="text-lg font-semibold text-navy">Demo emergency report</h2>
        <p className="text-sm leading-6 text-ink">
          READY → SUBMITTING → ACCEPTED / REJECTED / FAILED. Only a synthetic demo
          payload is sent. Real GPS is never included.
        </p>
        <p className="text-sm font-medium text-navy">Report status: {reportState}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            type="button"
            variant="teal"
            disabled={
              reportState === "SUBMITTING" ||
              reportState === "ACCEPTED" ||
              !syncReady
            }
            onClick={() => void submitDemoReport()}
          >
            {reportState === "SUBMITTING"
              ? "Submitting…"
              : "Confirm & submit demo report"}
          </Button>
          <Button
            type="button"
            variant="quiet"
            disabled={reportState === "SUBMITTING"}
            onClick={() => {
              setReportState("READY");
              setReport(null);
              setReportError(null);
            }}
          >
            Retry / reset report UI
          </Button>
        </div>
        {reportState === "SUBMITTING" ? (
          <p role="status" aria-live="polite" className="text-sm text-navy">
            Submitting demo report to EnatSafe…
          </p>
        ) : null}
        {reportState === "ACCEPTED" && report ? (
          <p
            role="status"
            aria-live="polite"
            className="rounded-2xl bg-cream px-4 py-3 text-sm font-medium text-forest"
          >
            Your demo emergency report was accepted by EnatSafe. Acceptance is by the
            demo backend only. No emergency services or contacts have been notified.
          </p>
        ) : null}
        {reportState === "REJECTED" && report ? (
          <p role="alert" className="rounded-2xl bg-lavender px-4 py-3 text-sm text-navy">
            Report rejected by EnatSafe. Nothing was sent.
          </p>
        ) : null}
        {reportState === "FAILED" ? (
          <p role="alert" className="rounded-2xl bg-lavender px-4 py-3 text-sm text-navy">
            Submission failed. No successful acceptance was recorded.
          </p>
        ) : null}
        {reportError ? (
          <p role="alert" className="rounded-2xl bg-lavender px-4 py-3 text-sm text-navy">
            {reportError}
          </p>
        ) : null}
        {report ? (
          <div className="space-y-3 rounded-2xl bg-cream p-4 text-sm text-forest">
            <dl className="grid gap-2">
              <div>
                <dt className="font-semibold">Backend acceptance</dt>
                <dd>{report.status}</dd>
              </div>
              <div>
                <dt className="font-semibold">Report reference</dt>
                <dd>{report.report_id}</dd>
              </div>
              <div>
                <dt className="font-semibold">Submission timestamp</dt>
                <dd>{report.created_at}</dd>
              </div>
              {report.event_id ? (
                <div>
                  <dt className="font-semibold">Emergency event ID</dt>
                  <dd>{report.event_id}</dd>
                </div>
              ) : null}
              <div>
                <dt className="font-semibold">Message</dt>
                <dd>{report.message}</dd>
              </div>
            </dl>
            <div className="rounded-2xl border border-sand bg-white p-3">
              <p className="font-semibold text-forest">
                Simulated trusted-contact notifications
              </p>
              <p className="mt-1 text-xs leading-5 text-ink">
                These statuses are local simulation records only. They do not mean a
                message was delivered or acknowledged by a real person.
              </p>
              {report.notifications.length === 0 ? (
                <p className="mt-2 text-sm text-ink">
                  No eligible active contacts with simulated notices enabled.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {report.notifications.map((item) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-sand px-3 py-2 text-sm"
                    >
                      <p className="font-medium">
                        {item.contact_display_name} ({item.contact_relationship_label})
                      </p>
                      <p className="text-xs text-ink">Status: {item.status}</p>
                      {item.failure_reason ? (
                        <p className="text-xs text-sos">{item.failure_reason}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </section>

      {syncLoading ? (
        <p
          role="status"
          aria-live="polite"
          className="rounded-2xl bg-white px-4 py-3 text-sm font-medium text-navy"
        >
          Synchronizing demonstration status with the demo service…
        </p>
      ) : null}

      {syncFailed ? (
        <section className="rounded-3xl border border-lavender bg-white p-5" aria-live="assertive">
          <h2 className="text-lg font-semibold text-navy">Synchronization unavailable</h2>
          <p role="alert" className="mt-2 text-sm leading-6 text-ink">
            {sync.error ??
              "Could not synchronize the demonstration event state. Begin is disabled until sync succeeds."}
          </p>
          <div className="mt-4">
            <Button type="button" onClick={() => void retrySync()}>
              Retry synchronization
            </Button>
          </div>
        </section>
      ) : null}

      <p aria-live="polite" className="rounded-2xl bg-white px-4 py-3 text-sm font-medium text-navy">
        Event status: {emergency.status.toLowerCase().split("_").join(" ")}
        {busy ? " — updating…" : ""}
        {syncLoading ? " — syncing…" : ""}
      </p>
      {emergency.requestError ? (
        <p role="alert" className="rounded-2xl bg-lavender px-4 py-3 text-sm leading-6 text-navy">
          {emergency.requestError}
        </p>
      ) : null}
      {emergency.eventId ? (
        <p className="text-xs leading-5 text-navy/70">
          Demo event ID: {emergency.eventId}
          {emergency.eventIsSimulated ? " (simulated)" : ""}
        </p>
      ) : null}

      {syncReady && emergency.status === "NONE" && sync.lastTerminalEvent ? (
        <section className="rounded-3xl bg-paper p-5">
          <h2 className="text-lg font-semibold text-navy">Previous demonstration (closed)</h2>
          <p className="mt-2 text-sm leading-6 text-ink">
            The most recent closed demo event was{" "}
            {sync.lastTerminalEvent.status.toLowerCase().split("_").join(" ")}.
          </p>
        </section>
      ) : null}

      {showBeginSection ? (
        <section className="rounded-3xl border border-lavender bg-white p-5">
          <h2 className="text-lg font-semibold text-navy">Step-by-step demonstration controls</h2>
          <p className="mt-2 text-sm leading-6 text-ink">
            Prefer “Confirm & submit demo report” above for the delivery confirmation
            flow. Begin remains available for the classic multi-step demo.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              disabled={actionsLocked || !canBegin}
              aria-busy={busy}
              onClick={() => void beginEmergency()}
            >
              {busy ? "Starting…" : "Begin emergency demonstration"}
            </Button>
            <Link href="/home" className="inline-flex min-h-11 items-center text-sm font-semibold text-purple">
              Return home
            </Link>
          </div>
        </section>
      ) : null}

      {emergency.status === "HELP_REQUESTED" ? (
        <section className="rounded-3xl border border-lavender bg-white p-5">
          <h2 className="text-lg font-semibold text-navy">Confirm this demonstration</h2>
          <p className="mt-2 text-sm leading-6 text-ink">
            Confirming records an explicit confirmation, then creates an on-screen
            demo alert only. No emergency service and no contact is reached.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              variant="teal"
              disabled={actionsLocked}
              onClick={() => void confirmEmergency()}
            >
              {busy ? "Confirming…" : "Confirm demonstration"}
            </Button>
            <Button
              type="button"
              variant="quiet"
              disabled={actionsLocked}
              onClick={() => void cancelEmergency()}
            >
              Cancel
            </Button>
          </div>
        </section>
      ) : null}

      {emergency.status === "USER_CONFIRMED" ? (
        <section className="rounded-3xl border border-lavender bg-white p-5">
          <h2 className="text-lg font-semibold text-navy">Confirmation recorded</h2>
          <p className="mt-2 text-sm leading-6 text-ink">
            Continue to create the on-screen demo alert. Nothing has been sent.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              variant="teal"
              disabled={actionsLocked}
              onClick={() => void confirmEmergency()}
            >
              {busy ? "Continuing…" : "Continue demonstration"}
            </Button>
            {canCancelEmergency(emergency) ? (
              <Button
                type="button"
                variant="quiet"
                disabled={actionsLocked}
                onClick={() => void cancelEmergency()}
              >
                Cancel
              </Button>
            ) : null}
          </div>
        </section>
      ) : null}

      {active ? (
        <section className="space-y-4 rounded-3xl border border-lavender bg-white p-5">
          <h2 className="text-lg font-semibold text-navy">{DEMO_ALERT_LABEL}</h2>
          <p className="text-sm leading-6 text-ink">
            Simulated options are on this screen. None of them leaves the device.
          </p>
          <LocationPanel />
          {!showContactNotice ? (
            <Button
              type="button"
              disabled={actionsLocked}
              onClick={() => void previewContactNotice()}
            >
              {busy ? "Updating…" : "Preview a simulated contact notice"}
            </Button>
          ) : (
            <SimulatedContactNoticePreview locationPreview={emergency.locationPreview} />
          )}
          {emergency.resolveConfirmation ? (
            <div className="rounded-2xl border border-teal/40 p-4">
              <p className="text-sm leading-6 text-ink">
                Mark this demonstration resolved on this device? This does not
                notify anyone.
              </p>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <Button
                  type="button"
                  variant="teal"
                  disabled={actionsLocked}
                  onClick={() => void resolveEmergency()}
                >
                  {busy ? "Resolving…" : "Confirm resolved"}
                </Button>
                <Button
                  type="button"
                  variant="quiet"
                  disabled={actionsLocked}
                  onClick={() => dispatch({ type: "dismissResolve" })}
                >
                  Not yet
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="quiet"
              disabled={actionsLocked}
              onClick={() => dispatch({ type: "askResolve" })}
            >
              I am safe
            </Button>
          )}
          <Button
            type="button"
            variant="quiet"
            disabled={actionsLocked}
            onClick={() => void cancelEmergency()}
          >
            Cancel demonstration
          </Button>
        </section>
      ) : null}

      {emergency.status === "CANCELLED" ? (
        <section className="rounded-3xl bg-white p-5">
          <h2 className="text-lg font-semibold text-navy">Demonstration cancelled</h2>
          <p className="mt-2 text-sm leading-6 text-ink">
            Nothing was sent. Cancellation is not a delivered alert.
          </p>
        </section>
      ) : null}

      {emergency.status === "RESOLVED" ? (
        <section className="rounded-3xl bg-white p-5">
          <h2 className="text-lg font-semibold text-navy">Demonstration resolved on this device</h2>
          <p className="mt-2 text-sm leading-6 text-ink">
            The on-screen demo alert was marked resolved. Nothing was sent.
          </p>
        </section>
      ) : null}
    </div>
  );
}
