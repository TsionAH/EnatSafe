"use client";

import { useEffect, useState } from "react";
import { AsyncStatus } from "@/components/async-status";
import { SUPPORT_CATEGORIES } from "@/lib/demo-data";
import { loadSupportScreen } from "@/lib/api/read-screens";
import type { SupportDirectoryResponse } from "@/lib/api/types";

type SupportLoadState =
  | { status: "loading" }
  | { status: "ok"; data: SupportDirectoryResponse }
  | { status: "error"; message: string };

export function SupportScreen() {
  const [state, setState] = useState<SupportLoadState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    void loadSupportScreen().then((result) => {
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
        <h1 className="text-3xl font-semibold text-navy">Support directory</h1>
        <p className="mt-2 max-w-2xl leading-7 text-ink">
          This directory lists only independently verified organizations. Phone
          numbers are not shown in this prototype.
        </p>
      </div>
      {state.status === "loading" ? (
        <AsyncStatus message="Loading verified support directory…" />
      ) : null}
      {state.status === "error" ? <AsyncStatus tone="error" message={state.message} /> : null}
      {state.status === "ok" ? (
        <>
          <section className="rounded-3xl border border-lavender bg-white p-5">
            <h2 className="text-lg font-semibold text-navy">Verified organizations</h2>
            {state.data.organizations.length === 0 ? (
              <p className="mt-2 text-sm leading-6 text-ink" role="status" aria-live="polite">
                {state.data.empty_state}
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {state.data.organizations.map((organization) => (
                  <li key={organization.id} className="rounded-2xl bg-paper px-4 py-3 text-sm text-ink">
                    <p className="font-semibold text-navy">{organization.name}</p>
                    <p className="mt-1">Category: {organization.service_category}</p>
                    <p>Region: {organization.region}</p>
                    <p>Verification: {organization.verification_status}</p>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-sm text-purple">
              {state.data.is_simulated
                ? "Simulated directory response. Verified providers have not been added unless listed above."
                : "Directory response."}
            </p>
          </section>
          <section aria-labelledby="support-guidance-heading">
            <h2 id="support-guidance-heading" className="text-lg font-semibold text-navy">
              Guidance categories
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink">
              These labels describe future category areas only. They do not mean
              that organizations are available in this demonstration.
            </p>
            <ul className="mt-4 grid gap-4 md:grid-cols-2">
              {SUPPORT_CATEGORIES.map((category) => (
                <li key={category.id} className="rounded-3xl border border-lavender bg-white p-5">
                  <h3 className="text-base font-semibold text-navy">{category.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-ink">{category.detail}</p>
                </li>
              ))}
            </ul>
          </section>
        </>
      ) : null}
    </div>
  );
}
