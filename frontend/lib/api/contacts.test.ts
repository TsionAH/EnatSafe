import assert from "node:assert/strict";
import test from "node:test";

import { createContact, deleteContact, updateContact } from "./resources.ts";

type FetchCall = {
  url: string;
  init?: RequestInit;
};

const originalFetch = globalThis.fetch;
const originalBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

function installFetch(handler: (call: FetchCall) => Promise<Response>): FetchCall[] {
  const calls: FetchCall[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input.toString();
    const call = { url, init };
    calls.push(call);
    return handler(call);
  }) as typeof fetch;
  return calls;
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test.afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalBaseUrl === undefined) {
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
  } else {
    process.env.NEXT_PUBLIC_API_BASE_URL = originalBaseUrl;
  }
});

test("createContact posts synthetic contact fields without phones", async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:8000";
  const calls = installFetch(async () =>
    jsonResponse(201, {
      contact: {
        id: "demo-contact-9",
        user_id: "demo-user-1",
        display_name: "Demo contact C",
        relationship_label: "Cousin",
        is_demo_record: true,
        is_active: true,
        emergency_notifications_enabled: true,
      },
      is_simulated: true,
    }),
  );

  const result = await createContact({
    display_name: "Demo contact C",
    relationship_label: "Cousin",
  });
  assert.equal(result.contact.display_name, "Demo contact C");
  assert.equal(calls[0]?.init?.method, "POST");
  const body = JSON.parse(String(calls[0]?.init?.body)) as Record<string, unknown>;
  assert.equal("phone_number" in body, false);
});

test("updateContact patches activation flags", async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:8000";
  installFetch(async () =>
    jsonResponse(200, {
      contact: {
        id: "demo-contact-1",
        user_id: "demo-user-1",
        display_name: "Demo contact A",
        relationship_label: "Sister",
        is_demo_record: true,
        is_active: false,
        emergency_notifications_enabled: false,
      },
      is_simulated: true,
    }),
  );

  const result = await updateContact("demo-contact-1", {
    is_active: false,
    emergency_notifications_enabled: false,
  });
  assert.equal(result.contact.is_active, false);
  assert.equal(result.contact.emergency_notifications_enabled, false);
});

test("deleteContact uses DELETE", async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:8000";
  const calls = installFetch(async () => new Response(null, { status: 204 }));
  await deleteContact("demo-contact-1");
  assert.equal(calls[0]?.init?.method, "DELETE");
});
