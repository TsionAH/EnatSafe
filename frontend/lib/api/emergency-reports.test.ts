import assert from "node:assert/strict";
import test from "node:test";

import { payloadContainsBrowserCoordinates } from "../browser-geolocation.ts";
import { submitConfirmedDemoEmergencyReport } from "./emergency-reports.ts";

const originalFetch = globalThis.fetch;
const originalBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalBaseUrl === undefined) {
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
  } else {
    process.env.NEXT_PUBLIC_API_BASE_URL = originalBaseUrl;
  }
});

test("confirmed report payload never includes GPS coordinates", () => {
  const payload = { confirmed: true, is_simulated: true as const };
  assert.equal(payloadContainsBrowserCoordinates(payload), false);
});

test("accepted report response surfaces simulated notification statuses", async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:8000";
  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        report_id: "demorpt_abc",
        status: "ACCEPTED",
        created_at: "2026-12-05T12:00:00Z",
        event_id: "evt_1",
        reason: null,
        is_simulated: true,
        contacts_emergency_services: false,
        message: "Demo report accepted by EnatSafe.",
        notifications_are_simulated: true,
        notifications: [
          {
            id: "demonotif_1",
            emergency_event_id: "evt_1",
            report_id: "demorpt_abc",
            trusted_contact_id: "demo-contact-1",
            contact_display_name: "Demo contact A",
            contact_relationship_label: "Sister",
            status: "SIMULATED_ACCEPTED",
            created_at: "2026-12-05T12:00:00Z",
            updated_at: "2026-12-05T12:00:00Z",
            failure_reason: null,
            is_simulated: true,
            provider: "simulated_demo",
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    )) as typeof fetch;

  const result = await submitConfirmedDemoEmergencyReport();
  assert.equal(result.status, "ACCEPTED");
  assert.equal(result.notifications[0]?.status, "SIMULATED_ACCEPTED");
  assert.equal(result.notifications_are_simulated, true);
});
