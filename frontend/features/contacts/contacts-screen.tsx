"use client";

import { useEffect, useState } from "react";
import { AsyncStatus } from "@/components/async-status";
import { loadContactsScreen } from "@/lib/api/read-screens";
import type { DemoContactsResponse } from "@/lib/api/types";

type ContactsLoadState =
  | { status: "loading" }
  | { status: "ok"; data: DemoContactsResponse }
  | { status: "error"; message: string };

export function ContactsScreen() {
  const [state, setState] = useState<ContactsLoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    void loadContactsScreen().then((result) => {
      if (cancelled) {
        return;
      }
      if (result.status === "ok") {
        setState({ status: "ok", data: result.data });
        return;
      }
      setState({ status: "error", message: result.message });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-semibold text-navy">Trusted contacts</h1>
        <p className="mt-2 max-w-2xl leading-7 text-ink">
          These labels are fictional and exist only for the demonstration. They
          are not real people. No phone number, email address, or message is
          collected or sent.
        </p>
      </div>
      {state.status === "loading" ? (
        <AsyncStatus message="Loading demonstration contacts…" />
      ) : null}
      {state.status === "error" ? <AsyncStatus tone="error" message={state.message} /> : null}
      {state.status === "ok" && state.data.contacts.length === 0 ? (
        <AsyncStatus message="No fictional trusted contacts are listed for this demonstration." />
      ) : null}
      {state.status === "ok" && state.data.contacts.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2">
          {state.data.contacts.map((contact) => (
            <li key={contact.id} className="rounded-3xl border border-lavender bg-white p-5">
              <h2 className="text-lg font-semibold text-navy">{contact.display_name}</h2>
              <p className="mt-1 text-sm text-ink">Relationship: {contact.relationship_label}</p>
              <p className="mt-3 text-sm text-purple">
                {contact.is_demo_record
                  ? "Fictional demonstration label"
                  : "Demonstration contact label"}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
      {state.status === "ok" && state.data.is_simulated ? (
        <p className="text-sm leading-6 text-purple">
          Simulated trusted-contact labels only. Nothing is sent.
        </p>
      ) : null}
    </div>
  );
}
