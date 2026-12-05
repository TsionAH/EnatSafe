"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { LocationPanel } from "@/features/location/location-panel";
import { useDemo } from "@/features/demo/demo-provider";
import {
  loadContactsScreen,
  type ReadScreenResult,
} from "@/lib/api/read-screens";
import type { DemoContactsResponse } from "@/lib/api/types";
import { DEMO_ALERT_LABEL } from "@/lib/disclosure";
import {
  canBeginEmergency,
  canCancelEmergency,
  isDemoEventActive,
  type LocationPreview,
} from "@/lib/emergency";
import { simulatedContactNoticeAudience } from "@/lib/simulated-contact-notice";

type ContactsNoticeState =
  | { status: "loading" }
  | ReadScreenResult<DemoContactsResponse>;

/**
 * Mounted only while the simulated notice preview is visible.
 * Loads backend contact labels; never falls back to unrelated local fixtures.
 */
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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-semibold text-navy">Emergency demonstration</h1>
        <p className="mt-2 max-w-2xl leading-7 text-ink">
          This flow is a simulation. It does not call, text, or notify anyone.
          You can cancel and return home.
        </p>
      </div>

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
        Status: {emergency.status.toLowerCase().split("_").join(" ")}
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
            Closed events are not restored as an active workflow. You can begin a new
            demonstration when ready.
          </p>
          <p className="mt-2 text-xs leading-5 text-navy/70">
            Previous demo event ID: {sync.lastTerminalEvent.id}
          </p>
        </section>
      ) : null}

      {showBeginSection ? (
        <section className="rounded-3xl border border-lavender bg-white p-5">
          <h2 className="text-lg font-semibold text-navy">
            {emergency.status === "NONE" ? "Before anything starts" : "Start another demonstration"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-ink">
            This screen is a simulation only. Starting the demonstration creates a
            backend demo event only after you press Begin. Opening this page alone
            does not create an event.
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
            The demonstration was explicitly confirmed on the demo service. Continue
            to create the on-screen demo alert. Nothing has been sent.
          </p>
          {busy ? (
            <p aria-live="polite" className="mt-3 text-sm font-medium text-navy">
              Creating the simulated demo alert…
            </p>
          ) : null}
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
          {showContactNotice ? (
            <div className="rounded-2xl bg-paper p-4 text-sm leading-6 text-navy">
              <p className="font-semibold">Demonstration complete on this screen</p>
              <p className="mt-2">
                Nothing was sent. No call, message, or location left this device.
              </p>
            </div>
          ) : null}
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
          <div className="mt-4">
            <Link href="/home" className="inline-flex min-h-11 items-center font-semibold text-purple">
              Return home
            </Link>
          </div>
        </section>
      ) : null}

      {emergency.status === "RESOLVED" ? (
        <section className="rounded-3xl bg-white p-5">
          <h2 className="text-lg font-semibold text-navy">Demonstration resolved on this device</h2>
          <p className="mt-2 text-sm leading-6 text-ink">
            The on-screen demo alert was marked resolved. Nothing was sent.
          </p>
          <div className="mt-4">
            <Link href="/home" className="inline-flex min-h-11 items-center font-semibold text-purple">
              Return home
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
