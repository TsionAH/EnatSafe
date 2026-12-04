"use client";

import Link from "next/link";
import { Button } from "@/components/ui";
import { LocationPanel } from "@/features/location/location-panel";
import { useDemo } from "@/features/demo/demo-provider";
import { DEMO_CONTACTS } from "@/lib/demo-data";
import { DEMO_ALERT_LABEL } from "@/lib/disclosure";
import { isDemoEventActive } from "@/lib/emergency";

export function EmergencyScreen() {
  const { emergency, dispatch } = useDemo();
  const active = isDemoEventActive(emergency);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-semibold text-navy">Emergency demonstration</h1>
        <p className="mt-2 max-w-2xl leading-7 text-ink">
          This flow is a simulation. It does not call, text, or notify anyone.
          You can cancel and return home.
        </p>
      </div>
      <p aria-live="polite" className="rounded-2xl bg-white px-4 py-3 text-sm font-medium text-navy">
        Status: {emergency.status.toLowerCase().split("_").join(" ")}
      </p>

      {emergency.status === "NONE" ? (
        <section className="rounded-3xl border border-lavender bg-white p-5">
          <h2 className="text-lg font-semibold text-navy">Before anything starts</h2>
          <p className="mt-2 text-sm leading-6 text-ink">
            This screen is a simulation only. Starting the demonstration moves
            to a separate confirmation step. No alert exists just because you
            opened this page.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Button type="button" onClick={() => dispatch({ type: "requestHelp" })}>
              Begin emergency demonstration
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
            Confirming creates an on-screen demo alert only. No emergency
            service and no contact is reached.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Button type="button" variant="teal" onClick={() => dispatch({ type: "confirmHelp" })}>
              Confirm demonstration
            </Button>
            <Button type="button" variant="quiet" onClick={() => dispatch({ type: "cancel" })}>
              Cancel
            </Button>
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
          {emergency.status !== "DEMO_CONTACT_NOTIFICATION" ? (
            <Button type="button" onClick={() => dispatch({ type: "previewNotification" })}>
              Preview a simulated contact notice
            </Button>
          ) : (
            <div className="rounded-2xl bg-lavender p-4 text-sm leading-6 text-navy">
              <p className="font-semibold">Simulated notice preview</p>
              <p className="mt-2">
                Shown for {DEMO_CONTACTS.map((contact) => `${contact.displayName} (${contact.relationship})`).join(" and ")}.
                {" "}
                {emergency.locationPreview === "none" || emergency.locationPreview === "unavailable"
                  ? "No location was included."
                  : "A location preview exists only on this screen and was not included in a message."}
              </p>
              <p className="mt-2">{DEMO_ALERT_LABEL}</p>
            </div>
          )}
          {emergency.status === "DEMO_CONTACT_NOTIFICATION" ? (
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
                <Button type="button" variant="teal" onClick={() => dispatch({ type: "confirmResolve" })}>
                  Confirm resolved
                </Button>
                <Button type="button" variant="quiet" onClick={() => dispatch({ type: "dismissResolve" })}>
                  Not yet
                </Button>
              </div>
            </div>
          ) : (
            <Button type="button" variant="quiet" onClick={() => dispatch({ type: "askResolve" })}>
              I am safe
            </Button>
          )}
          <Button type="button" variant="quiet" onClick={() => dispatch({ type: "cancel" })}>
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
