import assert from "node:assert/strict";
import test from "node:test";

import { ApiClientError, apiRequest, getApiBaseUrl } from "./client.ts";
import { createEmergencyEvent, patchEmergencyStatus } from "./resources.ts";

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

test("getApiBaseUrl uses the environment variable and strips a trailing slash", () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:8000/";
  assert.equal(getApiBaseUrl(), "http://127.0.0.1:8000");
});

test("getApiBaseUrl falls back to the documented local backend URL", () => {
  delete process.env.NEXT_PUBLIC_API_BASE_URL;
  assert.equal(getApiBaseUrl(), "http://127.0.0.1:8000");
});

test("apiRequest parses a successful JSON response", async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "http://127.0.0.1:8000";
  const calls = installFetch(async () =>
    jsonResponse(200, { status: "ok", service: "enatsafe-api", mode: "demonstration" }),
  );

  const result = await apiRequest<{ status: string }>("/health");
  assert.equal(result.status, "ok");
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.url, "http://127.0.0.1:8000/health");
  assert.equal(calls[0]?.init?.method, "GET");
});

test("apiRequest maps a documented backend error body", async () => {
  installFetch(async () =>
    jsonResponse(409, {
      error: {
        code: "invalid_transition",
        message: "That status change is not allowed.",
      },
    }),
  );

  await assert.rejects(
    () =>
      apiRequest("/api/demo/emergency-events/event-1/status", {
        method: "PATCH",
        body: { status: "RESOLVED" },
      }),
    (error: unknown) => {
      assert.ok(error instanceof ApiClientError);
      assert.equal(error.status, 409);
      assert.equal(error.code, "invalid_transition");
      assert.equal(error.message, "That status change is not allowed.");
      return true;
    },
  );
});

test("apiRequest maps network failures to a typed error", async () => {
  installFetch(async () => {
    throw new TypeError("fetch failed");
  });

  await assert.rejects(
    () => apiRequest("/health"),
    (error: unknown) => {
      assert.ok(error instanceof ApiClientError);
      assert.equal(error.code, "network_error");
      assert.equal(error.status, null);
      return true;
    },
  );
});

test("apiRequest rejects invalid JSON responses", async () => {
  installFetch(async () => new Response("not-json", { status: 200 }));

  await assert.rejects(
    () => apiRequest("/health"),
    (error: unknown) => {
      assert.ok(error instanceof ApiClientError);
      assert.equal(error.code, "invalid_json");
      return true;
    },
  );
});

test("createEmergencyEvent posts only the documented fields and no user_id", async () => {
  const calls = installFetch(async () =>
    jsonResponse(200, {
      event: {
        id: "event-1",
        user_id: "demo-user-1",
        status: "HELP_REQUESTED",
        created_at: "2026-12-05T00:00:00Z",
        resolved_at: null,
        is_simulated: true,
      },
      is_simulated: true,
    }),
  );

  const response = await createEmergencyEvent();
  assert.equal(response.event.status, "HELP_REQUESTED");
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.url, "http://127.0.0.1:8000/api/demo/emergency-events");
  assert.equal(calls[0]?.init?.method, "POST");

  const body = JSON.parse(String(calls[0]?.init?.body)) as Record<string, unknown>;
  assert.deepEqual(body, { status: "HELP_REQUESTED", is_simulated: true });
  assert.equal(Object.hasOwn(body, "user_id"), false);
});

test("patchEmergencyStatus sends PATCH with the status payload", async () => {
  const calls = installFetch(async () =>
    jsonResponse(200, {
      event: {
        id: "event-1",
        user_id: "demo-user-1",
        status: "USER_CONFIRMED",
        created_at: "2026-12-05T00:00:00Z",
        resolved_at: null,
        is_simulated: true,
      },
      is_simulated: true,
    }),
  );

  await patchEmergencyStatus("event-1", "USER_CONFIRMED");
  assert.equal(calls[0]?.url, "http://127.0.0.1:8000/api/demo/emergency-events/event-1/status");
  assert.equal(calls[0]?.init?.method, "PATCH");
  assert.deepEqual(JSON.parse(String(calls[0]?.init?.body)), { status: "USER_CONFIRMED" });
});
